import { aiLanguageOf, isAiLanguage } from '../../locales/crm-ai/languages.js';
import { normalizePhone } from './phone.js';
import { decodeRow, encodeRow, jsonValue } from './values.js';
import {
  DATABASE_ORDERS,
  ORDER_IN_MEMORY_LIMIT,
  orderKey,
  orderKind,
  orderRecords,
} from './list-order.js';
import { resolveTitles } from './titles.js';
import { servedLocale } from './served-locale.js';
import {
  hasCurrency,
  summarizeRows,
  SUMMARY_ROW_LIMIT,
  validateSummary,
  type Summary,
  type SummaryRequest,
} from './summary.js';
import { asEntity, toText } from './schema.js';
import {
  CUSTOM_FIELDS_SETTING,
  checkCustomFields,
  customChoiceLikes,
  customFieldEntities,
  customFieldsFor,
  deleteCustomField,
  hasCustomFields,
  holdsCustomFields,
  mergeCustomValues,
  readCustomFields,
  type CustomFieldEntity,
  type CustomFieldHolder,
  type CustomFieldSettings,
} from './custom-fields.js';
import { upsertCrmSetting } from './upsert-setting.js';
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import type {
  DatabaseManager,
  Expression,
  ExpressionBuilder,
  QueryAdapter,
  SelectQuery,
  Row,
  SqlBool,
} from '@nocobase/db';
import type {
  AppAuthorization,
  DatabaseAuthorizationConditions,
} from '@nocobase/app-plugin-authorization/server';
import {
  approvalCapabilitySets,
  assertFields,
  capability,
  compileFilter,
  conditions,
  omitForbiddenRelation,
  outputFields,
  requireCapability,
  roleOf,
  roles,
  type Actor,
  listUsers,
} from './authorization.js';
import {
  CrmError,
  defaultSettings,
  defaultCurrencyFor,
  defaultTimeZoneFor,
  definitions,
  entities,
  fieldsFor,
  object,
  type CrmRecord,
  type CrmSettings,
  type Entity,
} from './schema.js';
import { capabilityActions } from './resources.js';
import { jsonTextLike } from './json-text.js';
import { LONG_TEXT_LIMIT } from './limits.js';
import { CrmComments } from './comments.js';
import { CrmApprovals } from './approvals.js';
import type { ApprovalFlow } from './approval-flow.js';
import {
  recordHistory,
  recordSave,
  writeHistory,
  RELATED_PAGE,
  type HistoryOptions,
} from './history.js';
import { array } from './record-fields.js';
import { writeRules, prepareWrite } from './record-write.js';

export { array, sellerRoles } from './record-fields.js';
export { RELATED_PAGE } from './history.js';

export interface ListOptions {
  search?: string;
  status?: string;
  ownerId?: string;
  companyId?: string;
  leadId?: string;
  opportunityId?: string;
  contactId?: string;
  source?: string;
  // "true" / "false": contacts by whether they are still at the company.
  employed?: string;
  // Tasks a user is an internal participant of (their id).
  participantId?: string;
  topic?: string;
  approverId?: string;
  from?: string;
  to?: string;
  // Tasks by when they happen (ISO instants), for the calendar's month.
  dueFrom?: string;
  dueTo?: string;
  // Everything but this status: a picker that must not offer converted leads.
  excludeStatus?: string;
  // "true": the leads in the lead pool, which no one owns (lead-pool.ts).
  pool?: string;
  // Tasks a user runs or takes part in: their own agenda.
  involvedId?: string;
  // Companies or contacts by their select custom fields: a JSON object of
  // field keys and the choice each must hold (custom-fields.ts).
  custom?: string;
  // The order rows come in: a column this reader may read, a leading minus
  // for descending; the default is newest first by creation. The columns a
  // list page's headers sort by are ordered by what the page shows
  // (list-order.ts).
  sort?: string;
  // Restrict to these records: how a statistic's count becomes the list it
  // counted. Comma-separated in the query string. An empty list matches
  // nothing, which is what a zero count should show.
  ids?: string;
  page?: number;
  pageSize?: number;
}

// Participants are a JSON array of ids, which the column keeps as JSON
// text in a JSON string (`"[\"id\"]"`, as every JSON column here), so an
// id reads `\"id\"`; plain JSON (`["id"]`) is matched too. The quote
// before the id and the one after it mark membership; past the
// backslash, which `_` stands for, since a LIKE pattern has no escape
// every database reads alike. So no shorter id that begins another
// matches; in plain JSON one a character longer could, but the users'
// ids are of one length.
function participantLikes(id: string): string[] {
  const bare = id.replace(/[%_"\\]/g, '');
  return [`%"${bare}"%`, `%"${bare}_"%`];
}

// The fields a search looks in, where the kind of record has them.
const SEARCH_FIELDS = [
  'name',
  'company',
  'email',
  'phone',
  'website',
  'linkedin',
];

// A search's words: split on spaces and the punctuation people put between
// terms, at most eight. The LIKE wildcards split words too, since the query
// layer has no way to escape them: a typed "%" or "_" never matches
// everything.
export function searchWords(text: string): string[] {
  return text
    .split(/[\s,，、;；/|()（）[\]【】%_\\]+/u)
    .map((word) => word.trim())
    .filter(Boolean)
    .slice(0, 8);
}

// Past this many rows a word matches, PostgreSQL's search falls back to a
// match of the letters' case (CrmService.containing).
const CASELESS_LIMIT = 5000;

export interface ListResult {
  data: CrmRecord[];
  total: number;
  page: number;
  pageSize: number;
}
// What a delete must not orphan: the child objects, by the field that points
// at the parent. Shared by remove(), which refuses when any exist, and
// detail(), which counts them so the confirmation can say what is in the way.
export function deletionChecks(entity: Entity): [Entity, string][] {
  // Tasks are not listed for companies: they are handled like a lead's,
  // deleted when the company was their only anchor and unlinked otherwise.
  // Contacts have no blockers: the places that mention one (an opportunity's
  // contact list, a task's participants, a converted lead's pointer)
  // are cleaned up by remove() instead, since none of them needs the contact
  // to stay valid.
  return entity === 'companies'
    ? [
        ['contacts', 'companyId'],
        ['opportunities', 'companyId'],
        ['leads', 'convertedCompanyId'],
      ]
    : entity === 'opportunities'
      ? // Only approvals block: they are an audit trail that cannot follow
        // the deal out. Tasks cascade or unlink as they do for an
        // company; a converted lead's pointer is cleared.
        [['approvals', 'opportunityId']]
      : [];
}

// One message the CRM sends a person: what happened (`event`) on which
// record, keyed by the event so it is sent once, and for a mention or a reply
// the comment it concerns.
export interface CrmMessage {
  entity: Entity;
  recordId: string;
  recipientId: string;
  event: string;
  key: string;
  commentId?: string;
}

// Whether the work running now tells anyone of what it changes
// (CrmService.quietly).
const quiet = new AsyncLocalStorage<boolean>();

// Why the reader may not edit or delete a record (CrmService.detail).
export type Refusal = 'noPermission' | 'notOwn' | 'state';

// Requests someone decided, or whose waiting ones they are asked to decide.
const decidedBy =
  (userId: string, waiting: readonly string[]) => (eb: ExpressionBuilder) =>
    eb.or([
      eb.and([eb('approverId', '=', userId), eb('status', '!=', 'draft')]),
      ...(waiting.length ? [eb('id', 'in', [...waiting])] : []),
    ]);

export class CrmService {
  private readonly approvals: CrmApprovals;
  private readonly comments = new CrmComments(this, (message) =>
    this.sendMessage(message),
  );
  // The settings a company has not chosen: `defaultSettings`, the AI's
  // language, the currency and the business time zone following the
  // application's (`i18n.defaultLocale`, APP_DEFAULT_LOCALE), so a
  // deployment that starts in Chinese has its AI write Chinese, its amounts
  // in CNY and its days in Shanghai time until an administrator picks
  // otherwise.
  public readonly defaults: CrmSettings;
  constructor(
    public readonly database: DatabaseManager,
    public readonly authz: AppAuthorization,
    options: { defaultLocale?: string } = {},
  ) {
    this.approvals = new CrmApprovals(this);
    this.defaults = {
      ...defaultSettings,
      currency: defaultCurrencyFor(options.defaultLocale),
      timeZone: defaultTimeZoneFor(options.defaultLocale),
      // The application's language where the AI writes in it, else the
      // default.
      aiLanguage: options.defaultLocale
        ? aiLanguageOf(options.defaultLocale)
        : defaultSettings.aiLanguage,
    };
  }
  async settings(
    query: QueryAdapter = this.database.query(),
  ): Promise<CrmSettings> {
    const row = await query
      .selectFrom('crmSettings')
      .select('value')
      .where('id', '=', 'business')
      .executeTakeFirst();
    return this.businessSettings(row?.value);
  }
  businessSettings(value: unknown): CrmSettings {
    // Option lists live in code (schema.ts), not in the stored settings: a
    // stored value from before that decision is ignored rather than merged.
    // object() rejects a missing row (no settings saved yet); the defaults
    // then stand alone.
    const parsed = jsonValue(value);
    const stored = (
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? parsed
        : {}
    ) as Partial<CrmSettings>;
    // The former `user` choice (each user's own language) is gone: the chat
    // follows the user's language by itself, and the AI's own work uses one
    // language for the whole team, the default unless one was chosen.
    if (stored.aiLanguage !== undefined && !isAiLanguage(stored.aiLanguage))
      delete stored.aiLanguage;
    // The four switches of the in-app notifications, gone 2026-12-22: a
    // row from before drops them here, and is saved without them next.
    for (const key of Object.keys(stored))
      if (
        /^notify(?:Approvals|RecordChanges|Comments|TaskReminders)$/.test(key)
      )
        delete stored[key as keyof CrmSettings];
    return {
      ...this.defaults,
      ...stored,
      options: defaultSettings.options,
    };
  }
  // Whether the CRM's AI can run: there is a model to ask on the Agents
  // plugin (ai-model.ts `aiAvailable`), set by CrmProvider. The pages show
  // the AI's entries, and the follow-ups, reviews and captures run, only
  // then. Without it (the tests) there is no AI.
  aiCheck: (hasChatModel?: boolean) => Promise<boolean> = () =>
    Promise.resolve(false);
  async assistantEnabled(hasChatModel?: boolean): Promise<boolean> {
    return this.aiCheck(hasChatModel).catch(() => false);
  }
  // What each person may read, as their last workspace load found it
  // (server/routes/workspace.ts): the Agents plugin resolves the records a
  // message names inside its own transaction, where the authorization
  // service cannot read on SQLite, so the resolvers
  // (crm-agents/context.ts) read this instead. Ten minutes old at most;
  // missing or older, they resolve nothing (a message then names no
  // record, never one the person may not read).
  private readonly reads = new Map<
    string,
    {
      at: number;
      decisions: Record<string, DatabaseAuthorizationConditions | null>;
    }
  >();
  rememberReads(
    userId: string,
    decisions: Record<string, DatabaseAuthorizationConditions | null>,
  ): void {
    this.reads.set(userId, { at: Date.now(), decisions });
  }
  readsOf(
    userId: string,
  ): Record<string, DatabaseAuthorizationConditions | null> | null {
    const snapshot = this.reads.get(userId);
    return snapshot && Date.now() - snapshot.at < 10 * 60_000
      ? snapshot.decisions
      : null;
  }
  async mutate<T>(
    actor: Actor,
    fn: (actor: Actor, query: QueryAdapter) => Promise<T>,
  ): Promise<T> {
    // Snapshot authorization before opening SQLite's single-connection transaction.
    // Every SQL read/write still uses those record and field constraints inside it.
    const prepared: Actor = {
      ...actor,
      decisions: {},
      capabilities: {},
      users: await this.users(actor),
    };
    for (const entity of entities)
      for (const action of ['read', 'create', 'update', 'delete']) {
        try {
          prepared.decisions![`${toText(entity)}.${toText(action)}`] =
            await conditions(actor, entity, action);
        } catch {
          prepared.decisions![`${toText(entity)}.${toText(action)}`] = null;
        }
      }
    for (const action of capabilityActions)
      prepared.capabilities![`sales.${toText(action)}`] = await capability(
        actor,
        action,
      );
    prepared.capabilities!['settings.manage'] = await capability(
      actor,
      'manage',
      'settings',
    );
    // Work registered during the transaction (the messages a change
    // queues, the follow-ups it starts) runs once it has committed, so it
    // reads what the change wrote and a rolled-back change starts nothing.
    const afterCommit: (() => Promise<void>)[] = [];
    prepared.after = (callback) => {
      afterCommit.push(callback);
    };
    const result = await this.database.transaction((connection) => {
      prepared.transaction = connection;
      return fn(prepared, connection.query);
    });
    for (const callback of afterCommit) await callback();
    return result;
  }
  // The custom fields of companies and contacts (custom-fields.ts).
  async customFields(
    query: QueryAdapter = this.database.query(),
  ): Promise<CustomFieldSettings> {
    const row = await query
      .selectFrom('crmSettings')
      .select('value')
      .where('id', '=', CUSTOM_FIELDS_SETTING)
      .executeTakeFirst();
    return readCustomFields(row?.value);
  }
  // The custom fields of the objects whose values the reader may read,
  // turned on, for an agent naming the keys of a record's `customFields`;
  // refused to one who may read neither object.
  async readableCustomFields(actor: Actor): Promise<CustomFieldSettings> {
    const all = await this.customFields();
    const result: CustomFieldSettings = { companies: [], contacts: [] };
    let any = false;
    for (const entity of customFieldEntities) {
      try {
        const access = await conditions(actor, entity, 'read');
        if (!outputFields(entity, access).includes('customFields')) continue;
      } catch {
        continue;
      }
      any = true;
      result[entity] = all[entity].filter((f) => !f.archived && !f.deleted);
    }
    if (!any) throw new CrmError('forbidden', 403);
    return result;
  }
  // Saves the custom fields of the objects given; an object left out keeps
  // its own. Checked against what was kept inside the row's lock, so two
  // administrators saving at once cannot drop each other's fields.
  async saveCustomFields(
    actor: Actor,
    raw: unknown,
  ): Promise<CustomFieldSettings> {
    await requireCapability(actor, 'manage', 'settings');
    const input = object(raw);
    for (const key of Object.keys(input))
      if (!hasCustomFields(key)) throw new CrmError('invalidInput', 400, key);
    let failure: CrmError | undefined;
    await upsertCrmSetting(this.database, CUSTOM_FIELDS_SETTING, (current) => {
      const kept = readCustomFields(current);
      try {
        for (const entity of customFieldEntities)
          if (entity in input)
            kept[entity] = checkCustomFields(input[entity], kept[entity]);
      } catch (error) {
        failure = new CrmError(
          'invalidCustomFields',
          400,
          error instanceof Error ? error.message : undefined,
        );
      }
      return kept;
    });
    if (failure) throw failure;
    return this.customFields();
  }
  // The records of an object holding a value of one custom field, by id
  // with their values. The LIKE narrows to rows naming the key at all.
  private async customFieldHolders(
    entity: CustomFieldHolder,
    key: string,
    query: QueryAdapter,
  ): Promise<{ id: string; values: Record<string, unknown> }[]> {
    const table = definitions[entity].table;
    const naming = await jsonTextLike(
      this.database.connection(),
      table,
      'customFields',
      [`%${key.replace(/[%\\]/g, '')}%`],
    );
    const rows = await query
      .selectFrom(table)
      .select(['id', 'customFields'])
      .where((eb) => naming(eb))
      .execute();
    return rows.flatMap((row) => {
      const values = jsonValue(row.customFields);
      return values &&
        typeof values === 'object' &&
        !Array.isArray(values) &&
        key in values
        ? [{ id: toText(row.id), values: values as Record<string, unknown> }]
        : [];
    });
  }
  // How many records a custom field holds a value on: what deleting it
  // clears, said before it is deleted.
  async customFieldUsage(
    actor: Actor,
    entity: string,
    key: string,
  ): Promise<number> {
    await requireCapability(actor, 'manage', 'settings');
    if (!hasCustomFields(entity)) throw new CrmError('notFound', 404);
    const field = (await this.customFields())[entity].find(
      (f) => f.key === key && !f.deleted,
    );
    if (!field) throw new CrmError('notFound', 404);
    // Its object's records, and the leads holding it until they convert.
    const query = this.database.query();
    return (
      (await this.customFieldHolders(entity, key, query)).length +
      (await this.customFieldHolders('leads', key, query)).length
    );
  }
  // A custom field deleted: marked so in the definitions, where the
  // history's lines still find its label, and its values cleared from
  // every record, together.
  async deleteCustomField(
    actor: Actor,
    entity: string,
    key: string,
  ): Promise<CustomFieldSettings> {
    await requireCapability(actor, 'manage', 'settings');
    if (!hasCustomFields(entity)) throw new CrmError('notFound', 404);
    await this.database.transaction(async (connection) => {
      const query = connection.query;
      const all = await this.customFields(query);
      let next: CustomFieldSettings[CustomFieldEntity];
      try {
        next = deleteCustomField(all[entity], key);
      } catch (error) {
        const reason = error instanceof Error ? error.message : undefined;
        if (reason === 'key') throw new CrmError('notFound', 404);
        throw new CrmError('invalidCustomFields', 400, reason);
      }
      await query
        .updateTable('crmSettings')
        .set({ value: JSON.stringify({ ...all, [entity]: next }) })
        .where('id', '=', CUSTOM_FIELDS_SETTING)
        .execute();
      for (const table of [entity, 'leads'] as const)
        for (const holder of await this.customFieldHolders(table, key, query)) {
          const { [key]: _cleared, ...rest } = holder.values;
          await query
            .updateTable(definitions[table].table)
            .set(
              encodeRow({
                customFields: Object.keys(rest).length ? rest : null,
              }),
            )
            .where('id', '=', holder.id)
            .execute();
        }
    });
    return this.customFields();
  }
  async saveSettings(actor: Actor, raw: unknown): Promise<CrmSettings> {
    await requireCapability(actor, 'manage', 'settings');
    const input = object(raw);
    // The option lists, which reading the settings returns and which live in
    // code, may come back with them; they are dropped, not rejected. Anything
    // else unknown is a client bug worth surfacing. (The settings since
    // retired went from the stored row with 202611100001_crm_drop_retired_settings.)
    for (const key of Object.keys(input))
      if (!(key in defaultSettings)) {
        if (key === 'options') delete input[key];
        else throw new CrmError('invalidInput', 400, key);
      }
    const current = await this.settings();
    const value = { ...current, ...input };
    if (!/^[A-Z]{3}$/.test(value.currency))
      throw new CrmError('invalidInput', 400, 'currency');
    try {
      new Intl.DateTimeFormat('en', { timeZone: value.timeZone }).format();
    } catch {
      throw new CrmError('invalidInput', 400, 'timeZone');
    }
    if (!isAiLanguage(value.aiLanguage))
      throw new CrmError('invalidInput', 400, 'aiLanguage');
    for (const key of [
      'taskReminderMinutes',
      'closeReminderDays',
      'uncontactedDays',
      'leadStaleDays',
      'staleDays',
    ] as const)
      if (!Number.isFinite(value[key]) || value[key] < 0 || value[key] > 525600)
        throw new CrmError('invalidInput', 400, key);
    if (typeof value.leadPoolRecall !== 'boolean')
      throw new CrmError('invalidInput', 400, 'leadPoolRecall');
    // Written over the shipped guidance; blank goes back to it.
    if (
      typeof value.businessGuidance !== 'string' ||
      value.businessGuidance.length > LONG_TEXT_LIMIT
    )
      throw new CrmError('invalidInput', 400, 'businessGuidance');
    if (!value.businessGuidance.trim()) value.businessGuidance = '';
    // A nurture review is planned in whole days, within a year, as the AI
    // gives it.
    if (
      !Number.isInteger(value.nurtureReviewDays) ||
      value.nurtureReviewDays < 1 ||
      value.nurtureReviewDays > 365
    )
      throw new CrmError('invalidInput', 400, 'nurtureReviewDays');
    await this.database.transaction(async ({ query }) => {
      const existing = await query
        .selectFrom('crmSettings')
        .select('id')
        .where('id', '=', 'business')
        .executeTakeFirst();
      if (existing)
        await query
          .updateTable('crmSettings')
          .set(encodeRow({ value, updatedAt: new Date() }))
          .where('id', '=', 'business')
          .execute();
      else
        await query
          .insertInto('crmSettings')
          .values(encodeRow({ id: 'business', value, updatedAt: new Date() }))
          .execute();
    });
    this.settingsSaved?.(value);
    return value;
  }
  async users(actor: Actor): Promise<Row[]> {
    if (actor.users) return actor.users;
    await conditions(actor, 'leads', 'read');
    const [users, assignments, canApprove, inactive] = await Promise.all([
      listUsers(this.database),
      this.authz.permissionSets.listAssignments(),
      approvalCapabilitySets(this.authz),
      this.database
        .query()
        .selectFrom('user')
        .select('id')
        .where('disabledAt', 'is not', null)
        .execute(),
    ]);
    const disabled = new Set(inactive.map((row) => toText(row.id)));
    const capable = new Set<string>();
    const assignedRoles = new Map<string, Set<string>>();
    let everyone = false;
    for (const { subject, permissionSet } of assignments) {
      if (
        subject.type === 'authenticated' &&
        subject.id === '*' &&
        canApprove.has(permissionSet)
      )
        everyone = true;
      if (subject.type !== 'user') continue;
      if (canApprove.has(permissionSet)) capable.add(subject.id);
      const role = roleOf(permissionSet);
      if (!role) continue;
      const held = assignedRoles.get(subject.id) ?? new Set<string>();
      held.add(role);
      assignedRoles.set(subject.id, held);
    }
    return users.map((user) => {
      if (everyone) capable.add(user.id);
      const held = assignedRoles.get(user.id);
      return {
        id: user.id,
        name: user.name,
        username: user.username ?? null,
        email: user.email,
        roles: roles.filter((role) => held?.has(role)),
        // Disabled at the company, on the Users page: such a user cannot
        // sign in, and is not offered as an owner or approver either.
        disabled: disabled.has(toText(user.id)),
        // Active and holding the approve capability; whom a request is sent
        // to, the approval flow says (approvers.ts).
        canApprove: capable.has(user.id) && !disabled.has(toText(user.id)),
      };
    });
  }
  approversOf(...args: Parameters<CrmApprovals['approversOf']>) {
    return this.approvals.approversOf(...args);
  }
  withApprovers<T extends Row>(rows: readonly T[], query: QueryAdapter) {
    return this.approvals.withApprovers(rows, query);
  }
  // The Approvals plugin running the approvals (approval-flow.ts), set at
  // boot; without it a request moves in the CRM alone.
  approvalFlow?: ApprovalFlow;
  // Told of a step that failed once the change it was part of had committed.
  warnApproval?: (id: string, action: string, error: unknown) => void;
  approvalAsking<T>(id: string, actor: Actor, work: () => Promise<T>) {
    return this.approvals.asking(id, actor, work);
  }
  approvalMoved(...args: Parameters<CrmApprovals['approvalMoved']>) {
    return this.approvals.approvalMoved(...args);
  }
  approvalAction(...args: Parameters<CrmApprovals['approvalAction']>) {
    return this.approvals.approvalAction(...args);
  }
  // Set by CrmProvider to the lead evaluation (lead-evaluation.ts), for the
  // ways a lead is created one at a time outside the create route: the
  // assistant's create tool. Imports and the demo data are not evaluated.
  leadCreated?: (by: Actor, leadId: string) => void;
  // Set by CrmProvider to the opportunity follow-up
  // (opportunity-evaluation.ts), for a deal a conversion opened: the
  // conversion route (unless the person unticked it) and the assistant's
  // conversion tool.
  opportunityOpened?: (by: Actor, opportunityId: string) => void;
  // Set by CrmProvider: a task's status set to completed outside the
  // outcome dialogs (its form, a list, the assistant), which follow its
  // record up themselves; and a lead's company or website changed by a
  // person, which has the AI look the company up again.
  taskCompleted?: (by: Actor, task: CrmRecord) => void;
  // An approval approved or rejected: its deal is followed up again, so the
  // AI reads the decision (CrmProvider).
  approvalDecided?: (by: Actor, approval: CrmRecord) => void;
  // An approval submitted: the AI reviews it for its approver
  // (approval-review.ts, set by CrmProvider).
  approvalSubmitted?: (by: Actor, approval: CrmRecord) => void;
  leadCompanyChanged?: (by: Actor, leadId: string) => void;
  // Set by CrmProvider: whether the reader may open a WhatsApp message's
  // media, by its conversation (whatsapp/service.ts).
  whatsappFileReadable?: (actor: Actor, messageId: string) => Promise<boolean>;
  // Set by CrmProvider: WhatsApp customers follow the records they are
  // linked to when a lead is converted or merged, or a record deleted
  // (whatsapp/service.ts), inside the change's transaction.
  whatsappRecords?: {
    converted(
      query: QueryAdapter,
      leadId: string,
      contactId: string,
    ): Promise<void>;
    merged(query: QueryAdapter, keptId: string, otherId: string): Promise<void>;
    removed(
      query: QueryAdapter,
      entity: 'leads' | 'contacts',
      id: string,
    ): Promise<void>;
  };
  // Set by CrmAgentsProvider: an AI entry's run finished (a follow-up, a
  // review, a preparation), so a conversation that asked for it is told
  // (ai-watches.ts). Each worker calls it after writing the outcome.
  aiFinished?: (entryId: string) => Promise<void>;
  // Set by CrmProvider: the settings were saved (the assistant's prompt
  // follows the AI language setting).
  settingsSaved?: (settings: CrmSettings) => void;
  // Set by CrmProvider: sends one message to its recipient as an in-app
  // notification through the Notification plugin's notify(), once the
  // recipient may still read the record; true when it was sent.
  deliver?: (message: CrmMessage) => Promise<boolean>;
  // Runs work that tells nobody of what it changes (the demo dataset's
  // import, whose every assignment would otherwise reach an inbox), and,
  // inside it, work that does tell (the few messages the import shows on
  // purpose).
  quietly<T>(work: () => Promise<T>): Promise<T> {
    return quiet.run(true, work);
  }
  aloud<T>(work: () => Promise<T>): Promise<T> {
    return quiet.run(false, work);
  }
  // The language a user last used the CRM in, for work done on their behalf
  // while they are away (a lead evaluated for its owner).
  async localeOf(userId: string): Promise<string> {
    const preference = await this.database
      .query()
      .selectFrom('crmUserPreferences')
      .select('locale')
      .where('id', '=', userId)
      .executeTakeFirst();
    return servedLocale(preference?.locale);
  }
  async rememberLocale(actor: Actor): Promise<void> {
    const query = this.database.query();
    const preference = await query
      .selectFrom('crmUserPreferences')
      .select('locale')
      .where('id', '=', actor.id)
      .executeTakeFirst();
    if (preference && preference.locale !== actor.locale)
      await query
        .updateTable('crmUserPreferences')
        .set({ locale: actor.locale })
        .where('id', '=', actor.id)
        .execute();
    else if (!preference)
      await query
        .insertInto('crmUserPreferences')
        .values({ id: actor.id, locale: actor.locale })
        .execute();
  }
  // The ids of the records of one object this actor may read, as a
  // subquery for a condition on another table (the Agents page's runs,
  // agents.ts): how a count there keeps to what the reader may read without
  // reading the records. Narrowed to those someone decides (an approval's
  // approver) or does (a task's owner or participants), as the lists'
  // `approverId` and `involvedId` narrow them.
  async readableIds(
    actor: Actor,
    entity: Entity,
    narrow: { approverId?: string; involvedId?: string } = {},
  ): Promise<
    (eb: ExpressionBuilder) => ReturnType<ExpressionBuilder['selectFrom']>
  > {
    const access = await conditions(actor, entity, 'read');
    if (!outputFields(entity, access).length)
      throw new CrmError('forbidden', 403);
    const involved = entity === 'tasks' ? narrow.involvedId : undefined;
    const participant = involved
      ? await jsonTextLike(
          this.database.connection(),
          'crmTasks',
          'internalParticipants',
          participantLikes(involved),
        )
      : null;
    const waiting =
      narrow.approverId && entity === 'approvals'
        ? await this.approvals.waitingOn(
            this.database.query(),
            narrow.approverId,
          )
        : [];
    return (eb) => {
      let ids = eb
        .selectFrom(definitions[entity].table)
        .select('id')
        .where((inner) => compileFilter(inner, access.scope));
      if (narrow.approverId && entity === 'approvals')
        ids = ids.where(decidedBy(narrow.approverId, waiting));
      if (involved && participant)
        ids = ids.where((inner) =>
          inner.or([inner('ownerId', '=', involved), participant(inner)]),
        );
      return ids;
    };
  }

  // The records of one object this actor may read that match the list
  // filters, as a query still to be ordered and paged: the list and the
  // summary read the same rows.
  async filtered(
    actor: Actor,
    entity: Entity,
    options: ListOptions,
    query: QueryAdapter = this.database.query(),
  ) {
    const access = await conditions(actor, entity, 'read');
    const fields = outputFields(entity, access);
    if (!fields.length) throw new CrmError('forbidden', 403);
    const definition = definitions[entity];
    let select = query
      .selectFrom(definition.table)
      .select(fields)
      .where((eb) => compileFilter(eb, access.scope));
    select = this.filterColumns(select, entity, options);
    if (entity === 'tasks') select = await this.filterTasks(select, options);
    if (entity === 'approvals')
      select = await this.filterApprovers(select, options, query);
    // Ignore custom filters for readers who cannot read custom fields:
    // filtering would reveal their values.
    if (
      options.custom &&
      holdsCustomFields(entity) &&
      fields.includes('customFields')
    )
      select = await this.filterCustomChoices(
        select,
        entity,
        options.custom,
        query,
      );
    if (options.ids !== undefined) {
      const ids = options.ids.split(',').filter(Boolean);
      select = ids.length
        ? select.where('id', 'in', ids)
        : select.where('id', '=', '');
    }
    if (options.from) select = select.where('createdAt', '>=', options.from);
    if (options.to) select = select.where('createdAt', '<=', options.to);
    if (options.search)
      select = await this.filterSearch(
        select,
        actor,
        entity,
        fields,
        options.search,
        query,
      );
    return { select, fields, unrestricted: access.scope === true };
  }

  private filterColumns(
    select: SelectQuery,
    entity: Entity,
    options: ListOptions,
  ) {
    const definition = definitions[entity];
    for (const key of [
      'ownerId',
      'companyId',
      'leadId',
      'opportunityId',
      'source',
      'topic',
    ] as const)
      if (options[key] && fieldsFor(entity).includes(key))
        select = select.where(key, '=', options[key]);
    if (options.status && definition.statusField)
      select = select.where(definition.statusField, '=', options.status);
    if (options.pool === 'true' && entity === 'leads')
      select = select
        .where('ownerId', 'is', null)
        .where('status', 'in', ['new', 'working', 'nurturing']);
    // One status or several, comma-separated (a WhatsApp customer is
    // linked to neither a converted nor an invalid lead).
    if (options.excludeStatus && definition.statusField)
      select = select.where(
        definition.statusField,
        'not in',
        options.excludeStatus.split(',').filter(Boolean),
      );
    if (
      (options.employed === 'true' || options.employed === 'false') &&
      fieldsFor(entity).includes('employed')
    )
      select = select.where('employed', '=', options.employed === 'true');
    return select;
  }

  private async filterTasks(select: SelectQuery, options: ListOptions) {
    if (options.dueFrom) select = select.where('dueAt', '>=', options.dueFrom);
    if (options.dueTo) select = select.where('dueAt', '<=', options.dueTo);
    // The text match runs per database (json-text.ts).
    const takingPart = (id: string) =>
      jsonTextLike(
        this.database.connection(),
        'crmTasks',
        'internalParticipants',
        participantLikes(id),
      );
    if (options.participantId) {
      const participant = await takingPart(options.participantId);
      select = select.where((eb) => participant(eb));
    }
    if (options.involvedId) {
      const id = options.involvedId;
      const participant = await takingPart(id);
      select = select.where((eb) =>
        eb.or([eb('ownerId', '=', id), participant(eb)]),
      );
    }
    return select;
  }

  private async filterApprovers(
    select: SelectQuery,
    options: ListOptions,
    query: QueryAdapter,
  ) {
    // An approval waiting on someone, or decided by them.
    if (options.approverId)
      select = select.where(
        decidedBy(
          options.approverId,
          await this.approvals.waitingOn(query, options.approverId),
        ),
      );
    // An approval is mine whether I asked for it or decide it.
    if (options.involvedId) {
      const id = options.involvedId;
      const mine = decidedBy(id, await this.approvals.waitingOn(query, id));
      select = select.where((eb) => eb.or([eb('ownerId', '=', id), mine(eb)]));
    }
    return select;
  }

  private async filterCustomChoices(
    select: SelectQuery,
    entity: CustomFieldHolder,
    custom: string,
    query: QueryAdapter,
  ) {
    // A select custom field holding a choice; a field the object does not
    // have, or not a select one, is ignored as any filter the list does not
    // offer is.
    const wanted = jsonValue(custom);
    const fields = customFieldsFor(await this.customFields(query), entity);
    if (wanted && typeof wanted === 'object' && !Array.isArray(wanted))
      for (const [key, choice] of Object.entries(wanted)) {
        const field = fields.find((f) => f.key === key);
        if (field?.type !== 'select' || typeof choice !== 'string') continue;
        const holding = await jsonTextLike(
          this.database.connection(),
          definitions[entity].table,
          'customFields',
          customChoiceLikes(key, choice),
        );
        select = select.where((eb) => holding(eb));
      }
    return select;
  }

  private async filterSearch(
    select: SelectQuery,
    actor: Actor,
    entity: Entity,
    fields: string[],
    search: string,
    query: QueryAdapter,
  ) {
    const term = toText(search.slice(0, 200));
    const searchFields = SEARCH_FIELDS.filter((f) => fields.includes(f));
    // A company's and a contact's custom fields, for a reader who may
    // read them: a word in their JSON text (an id, a code, a choice).
    const inCustom = async (
      text: string,
    ): Promise<((eb: ExpressionBuilder) => Expression<SqlBool>) | null> => {
      const bare = text.replace(/["\\]/g, '');
      // Not what every value's key starts with (`cf_…`).
      if (
        !holdsCustomFields(entity) ||
        !fields.includes('customFields') ||
        bare.length < 2 ||
        'cf'.startsWith(bare.toLowerCase())
      )
        return null;
      return jsonTextLike(
        this.database.connection(),
        definitions[entity].table,
        'customFields',
        [`%${bare}%`],
      );
    };
    // A number typed as people write it (138 0000 5217, +86 …) finds the
    // number as it is kept, as one term.
    const phone = /^[\d\s+().-]{5,}$/.test(term.trim())
      ? normalizePhone(term)
      : '';
    if (phone && searchFields.includes('phone')) {
      const holding = await this.containing(
        definitions[entity].table,
        searchFields,
        term.trim(),
      );
      const custom = await inCustom(term.trim());
      select = select.where((eb) =>
        eb.or([
          eb('phone', 'like', `%${phone}%`),
          ...holding(eb),
          ...(custom ? [custom(eb)] : []),
        ]),
      );
    } else {
      // Otherwise word by word, in any order: every word matches one of
      // the search fields.
      const words = searchWords(term);
      if (!words.length || !searchFields.length)
        select = select.where('id', '=', '');
      // A deal and a contact are titled with their company's name, which
      // they link rather than hold: a word finds them through the
      // companies it names that the reader may read.
      const byCompany =
        (entity === 'opportunities' || entity === 'contacts') &&
        fields.includes('companyId')
          ? await this.companiesNamed(actor, words, query)
          : undefined;
      for (const word of words) {
        const companies = byCompany?.get(word) ?? [];
        const holding = await this.containing(
          definitions[entity].table,
          searchFields,
          word,
        );
        const custom = await inCustom(word);
        select = select.where((eb) =>
          eb.or([
            ...holding(eb),
            ...(custom ? [custom(eb)] : []),
            ...(companies.length ? [eb('companyId', 'in', companies)] : []),
          ]),
        );
      }
    }
    return select;
  }

  // Where any of the fields holds the text, ignoring case. LIKE does so on
  // SQLite (for ASCII letters) and on MySQL (by its default collation), but
  // matches case exactly on PostgreSQL, and the query layer has neither
  // lower() nor ILIKE. There a text with letters that have a case is looked
  // up first through the Repository, whose match can ignore it, and the
  // query keeps the rows found; a text so common it matches more than
  // CASELESS_LIMIT rows, which one statement should not list, is matched
  // with LIKE as it stands.
  private async containing(
    table: string,
    fields: readonly string[],
    text: string,
  ): Promise<(eb: ExpressionBuilder) => Expression<SqlBool>[]> {
    const like = (eb: ExpressionBuilder) =>
      fields.map((field) => eb(field, 'like', `%${text}%`));
    if (
      !fields.length ||
      this.database.connection().dialect !== 'postgres' ||
      text.toLowerCase() === text.toUpperCase()
    )
      return like;
    const rows = await this.database.repository(table).findMany({
      filter: (filter) =>
        filter.or(
          fields.map((field) =>
            filter.string(field).includes(text, { mode: 'insensitive' }),
          ),
        ),
      select: (select) => select.fields('id'),
      limit: CASELESS_LIMIT + 1,
    });
    if (rows.length > CASELESS_LIMIT) return like;
    const ids = rows.map((row) => toText(row.id));
    return (eb) => [ids.length ? eb('id', 'in', ids) : eb('id', '=', '')];
  }
  // For each word, the companies the reader may read whose name holds it
  // (at most 500 each).
  private async companiesNamed(
    actor: Actor,
    words: readonly string[],
    query: QueryAdapter,
  ): Promise<Map<string, string[]>> {
    const named = new Map<string, string[]>();
    let access;
    try {
      access = await conditions(actor, 'companies', 'read');
    } catch {
      return named;
    }
    if (!outputFields('companies', access).includes('name')) return named;
    for (const word of words) {
      const holding = await this.containing(
        definitions.companies.table,
        ['name'],
        word,
      );
      const rows = await query
        .selectFrom(definitions.companies.table)
        .select('id')
        .where((eb) => compileFilter(eb, access.scope))
        .where((eb) => eb.or(holding(eb)))
        .limit(500)
        .execute();
      named.set(
        word,
        rows.map((row) => toText(row.id)),
      );
    }
    return named;
  }
  // Decisions and history use the newest 1,000 matches, never a page count.
  async recentRecords(
    actor: Actor,
    entity: Entity,
    options: Pick<
      ListOptions,
      | 'ids'
      | 'ownerId'
      | 'approverId'
      | 'leadId'
      | 'companyId'
      | 'opportunityId'
    >,
  ): Promise<CrmRecord[]> {
    const { select } = await this.filtered(
      actor,
      entity,
      options,
      this.database.query(),
    );
    const rows = await select
      .orderBy('createdAt', 'desc')
      .orderBy('id', 'asc')
      .limit(1000)
      .execute();
    return this.decoded(entity, rows, this.database.query());
  }
  async list(
    actor: Actor,
    entity: Entity,
    options: ListOptions = {},
    query: QueryAdapter = this.database.query(),
  ): Promise<ListResult> {
    const page = Math.max(1, options.page ?? 1);
    const pageSize = Math.min(1000, Math.max(1, options.pageSize ?? 25));
    const { select, fields } = await this.filtered(
      actor,
      entity,
      options,
      query,
    );
    const sortField = (options.sort ?? '-createdAt').replace(/^-/, '');
    const direction = options.sort?.startsWith('-') === false ? 'asc' : 'desc';
    // A sort is by a column the reader may read: ordering by another would
    // leak its values through the order.
    const displayOrder = !DATABASE_ORDERS.has(sortField);
    if (displayOrder && !fields.includes(sortField))
      throw new CrmError('invalidInput', 400, 'sort');
    // On a tie, the one created later comes first, then a stable id.
    // Qualify the column to bypass the formatted timestamp projection
    // and let the task index supply both the order and the id tie-breaker.
    const orderColumn =
      entity === 'tasks' && sortField === 'createdAt'
        ? 'crmTasks.createdAt'
        : sortField;
    let ordered = select.orderBy(orderColumn, direction);
    if (sortField !== 'createdAt')
      ordered = ordered.orderBy('createdAt', 'desc');
    ordered = ordered.orderBy('id', 'asc');
    // Checking contact membership already reads the rows. Sort display
    // values only after filtering. PostgreSQL cannot order JSON in SQL.
    const matching = options.contactId
      ? (await (displayOrder ? select : ordered).execute()).filter(
          (row) =>
            entity !== 'tasks' &&
            array(row.contacts).some(
              (contact) => object(contact).contactId === options.contactId,
            ),
        )
      : undefined;
    const total =
      matching?.length ??
      Number(
        (
          await select
            .clearSelect()
            .select((eb) => [eb.fn.countAll().as('total')])
            .executeTakeFirst()
        )?.total ?? 0,
      );
    const offset = (page - 1) * pageSize;
    let records: Row[];
    // A sparse task filter can walk the entire ordering index for an empty page.
    if (entity === 'tasks' && offset >= total) {
      records = [];
    } else if (displayOrder && (matching || total <= ORDER_IN_MEMORY_LIMIT)) {
      const keyed =
        matching ??
        (await select
          .clearSelect()
          .select(['id', 'createdAt', sortField])
          .execute());
      const order = orderKind(entity, sortField);
      let names: Record<string, string> = {};
      if (order.kind === 'relation') {
        const ids = [
          ...new Set(keyed.map((r) => toText(r[sortField] ?? ''))),
        ].filter(Boolean);
        names =
          order.target === 'users'
            ? Object.fromEntries(
                (await this.users(actor)).map((u) => [
                  toText(u.id),
                  toText(u.name ?? ''),
                ]),
              )
            : (await resolveTitles(this, actor, {}, { [order.target]: ids }))
                .titles;
      }
      const keys = new Map(
        keyed.map((r) => [
          toText(r.id),
          orderKey(order, decodeRow(r)[sortField], names),
        ]),
      );
      const pageIds = orderRecords(keyed, keys, direction, actor.locale).slice(
        offset,
        offset + pageSize,
      );
      const rows =
        matching ??
        (pageIds.length
          ? await select.where('id', 'in', pageIds).execute()
          : []);
      const byId = new Map(rows.map((r) => [toText(r.id), r]));
      records = pageIds
        .map((id) => byId.get(id))
        .filter((r): r is Row => Boolean(r));
    } else {
      records = matching
        ? matching.slice(offset, offset + pageSize)
        : await ordered.limit(pageSize).offset(offset).execute();
    }
    return {
      data: await this.decoded(entity, records, query),
      total,
      page,
      pageSize,
    };
  }
  // Counts and totals over the records the list filters match, grouped by a
  // field or a period (summary.ts): the numbers a report is built on, read
  // within the same permission scope as the list.
  async summarize(
    actor: Actor,
    entity: Entity,
    options: ListOptions,
    request: SummaryRequest,
    query: QueryAdapter = this.database.query(),
  ): Promise<Summary> {
    // Contact membership is filtered after the query in the list; a
    // summary does not take it.
    const { select, fields } = await this.filtered(
      actor,
      entity,
      { ...options, contactId: undefined },
      query,
    );
    const settled = validateSummary(entity, fields, request);
    const count = await select
      .clearSelect()
      .select((eb) => [eb.fn.countAll().as('total')])
      .executeTakeFirst();
    const total = Number(count?.total ?? 0);
    const columns = [
      ...new Set(
        [
          settled.groupBy,
          ...(settled.measures ?? []),
          ...(hasCurrency(entity) && settled.measures?.length
            ? ['currency']
            : []),
        ].filter((c): c is string => !!c && fields.includes(c)),
      ),
    ];
    const rows = columns.length
      ? (
          await select
            .clearSelect()
            .select(columns)
            .orderBy('id', 'asc')
            .limit(SUMMARY_ROW_LIMIT)
            .execute()
        ).map((row) => decodeRow(row))
      : [];
    const { timeZone } = await this.settings(query);
    // Without a grouping or a measure, the count is the whole answer.
    if (!columns.length)
      return {
        total,
        truncated: false,
        groups: [{ key: null, count: total, measures: [] }],
        overall: [],
      };
    return summarizeRows(entity, rows, settled, { total, timeZone });
  }
  async get(
    actor: Actor,
    entity: Entity,
    id: string,
    query: QueryAdapter = this.database.query(),
    action = 'read',
  ): Promise<CrmRecord> {
    const access = await conditions(actor, entity, action);
    const fields =
      action === 'read' ? outputFields(entity, access) : fieldsFor(entity);
    const row = await query
      .selectFrom(definitions[entity].table)
      .select(fields)
      .where('id', '=', id)
      .where((eb) => compileFilter(eb, access.scope))
      .executeTakeFirst();
    if (!row) throw new CrmError('notFound', 404);
    return (await this.decoded(entity, [row], query))[0];
  }
  // Rows as records, an approval's with who decides it (approvers.ts).
  private async decoded(
    entity: Entity,
    rows: readonly Row[],
    query: QueryAdapter,
  ): Promise<CrmRecord[]> {
    const records = rows.map((row) => decodeRow(row) as CrmRecord);
    return entity === 'approvals'
      ? this.approvals.withApprovers(records, query)
      : records;
  }
  // A record's activity feed, newest first, a page at a time, with the
  // fields the reader may not see left out of each entry: people's changes,
  // the AI's proposals they confirmed and the AI's own work (an evaluation),
  // all of it or only the people's (`source: 'user'`) or the AI's
  // (`source: 'ai'`).
  async historyOf(
    actor: Actor,
    entity: Entity,
    id: string,
    options: HistoryOptions = {},
  ): Promise<{ data: Row[]; total: number; page: number; pageSize: number }> {
    const subject = await this.get(actor, entity, id);
    return recordHistory(this, actor, entity, id, subject, options);
  }

  // Keep permission predicates in SQL: they can use columns the reader
  // cannot see. A scoped action matches at most the same primary key.
  private async detailRecord(actor: Actor, entity: Entity, id: string) {
    const read = await conditions(actor, entity, 'read');
    const fields = outputFields(entity, read);
    if (!fields.length) throw new CrmError('forbidden', 403);
    const table = definitions[entity].table;
    let select = this.database
      .query()
      .selectFrom(`${table} as subject`)
      .select(fields.map((field) => `subject.${field}`))
      .where('subject.id', '=', id)
      .where((eb) => compileFilter(eb, read.scope, 'subject'));
    // Whether the role holds the action at all: refused outright, the page
    // says the role lacks it; held on a scope this record is outside, that
    // the record is not theirs.
    const held = { update: false, delete: false };
    const check = async (action: 'update' | 'delete', alias: string) => {
      try {
        const access = await conditions(actor, entity, action);
        held[action] = true;
        if (access.scope === true) return true;
        select = select
          .leftJoin(`${table} as ${alias}`, (join) =>
            join
              .onRef(`${alias}.id`, '=', 'subject.id')
              .on((eb) => compileFilter(eb, access.scope, alias)),
          )
          .select(`${alias}.id as ${alias}Id`);
      } catch (error) {
        if (!(error instanceof CrmError && error.code === 'forbidden'))
          throw error;
      }
      return false;
    };
    const editAll = await check('update', 'editable');
    const deleteAll = await check('delete', 'deletable');
    const row = await select.executeTakeFirst();
    if (!row) throw new CrmError('notFound', 404);
    const { editableId, deletableId, ...visible } = row;
    return {
      record: (await this.decoded(entity, [visible], this.database.query()))[0],
      canEdit: editAll || editableId != null,
      canDelete: deleteAll || deletableId != null,
      holdsEdit: held.update,
      holdsDelete: held.delete,
    };
  }

  // The record with the first page of its history and of each related list;
  // the page asks for further pages through the list and history endpoints.
  async detail(actor: Actor, entity: Entity, id: string): Promise<Row> {
    const subject = await this.detailRecord(actor, entity, id);
    const { record } = subject;
    let { canEdit, canDelete } = subject;
    // Why an action is refused, for the page to dim its button and say so
    // (`noPermission`, `notOwn`) or to leave it out (`state`, a business
    // state no permission changes).
    const refusal = (holds: boolean, can: boolean): Refusal | null =>
      can ? null : holds ? 'notOwn' : 'noPermission';
    let editRefusal = refusal(subject.holdsEdit, canEdit);
    let deleteRefusal = refusal(subject.holdsDelete, canDelete);
    // A business state outranks the reader's permissions: nobody may, so
    // nobody is shown a dimmed button.
    if (entity === 'leads' && record.status === 'converted') {
      editRefusal = deleteRefusal = 'state';
      canEdit = canDelete = false;
    }
    if (entity === 'approvals') {
      const own = record.ownerId === actor.id;
      const open = ['draft', 'withdrawn'].includes(toText(record.status));
      if (!open) editRefusal = 'state';
      else if (canEdit && !own) editRefusal = 'notOwn';
      canEdit = canEdit && own && open;
      if (
        canDelete &&
        !canEdit &&
        !(await capability(actor, 'manage', 'settings'))
      ) {
        deleteRefusal = editRefusal;
        canDelete = false;
      }
    }
    const related: Partial<Record<Entity, CrmRecord[]>> = {};
    const relatedTotals: Partial<Record<Entity, number>> = {};
    const blockers: Partial<Record<Entity, number>> = {};
    const query = this.database.query();
    const checks = new Map(canDelete ? deletionChecks(entity) : []);
    // Only a complete read scope on the very same foreign key can replace
    // a delete check. Hidden rows still prevent deletion.
    const reuseTotal = (child: Entity, field: string, total: number) => {
      if (checks.get(child) !== field) return;
      checks.delete(child);
      if (total) blockers[child] = total;
    };
    const firstPage = async (child: Entity, options: ListOptions) => {
      const result = await this.list(actor, child, {
        ...options,
        pageSize: RELATED_PAGE,
      }).catch(omitForbiddenRelation);
      if (!result) return;
      related[child] = result.data;
      relatedTotals[child] = result.total;
    };
    const byParent = async (
      child: Entity,
      field: 'companyId' | 'opportunityId',
      parent: string,
    ) => {
      const filtered = await this.filtered(
        actor,
        child,
        { [field]: parent },
        query,
      ).catch(omitForbiddenRelation);
      if (!filtered) return [];
      const { select, unrestricted } = filtered;
      // History needs the newest 1,000 approvals. The related tab shows
      // the first page of that same ordering.
      const limit = child === 'approvals' ? 1000 : RELATED_PAGE;
      const rows = await select
        .orderBy('createdAt', 'desc')
        .orderBy('id', 'asc')
        .limit(limit + 1)
        .execute();
      let total = rows.length;
      if (total > limit) {
        const count = await select
          .clearSelect()
          .select((eb) => [eb.fn.countAll().as('total')])
          .executeTakeFirstOrThrow();
        total = Number(count.total);
      }
      const data = await this.decoded(child, rows.slice(0, limit), query);
      related[child] = data.slice(0, RELATED_PAGE);
      relatedTotals[child] = total;
      if (unrestricted && parent === id) reuseTotal(child, field, total);
      return data;
    };
    const convertedFrom = async (field: string) => {
      const access = await conditions(actor, 'leads', 'read').catch(
        omitForbiddenRelation,
      );
      if (!access) return;
      related.leads = await query
        .selectFrom('crmLeads')
        .select(outputFields('leads', access))
        .where(field, '=', id)
        .where((eb) => compileFilter(eb, access.scope))
        .execute();
      if (access.scope === true)
        reuseTotal('leads', field, related.leads.length);
    };
    const pages: Promise<unknown>[] = [];
    let approvals: Promise<CrmRecord[]> | undefined;
    if (entity === 'leads')
      pages.push(firstPage('tasks', { leadId: id, sort: 'dueAt' }));
    if (entity === 'companies')
      pages.push(
        firstPage('tasks', { companyId: id, sort: 'dueAt' }),
        byParent('contacts', 'companyId', id),
        byParent('opportunities', 'companyId', id),
        convertedFrom('convertedCompanyId'),
      );
    if (entity === 'contacts') {
      // Contacts have no task relation. Preserve the empty page for task
      // readers and omit it for everyone else without loading any tasks.
      const access = await conditions(actor, 'tasks', 'read').catch(
        omitForbiddenRelation,
      );
      if (access && outputFields('tasks', access).length) {
        related.tasks = [];
        relatedTotals.tasks = 0;
      }
      pages.push(
        firstPage('opportunities', { contactId: id }),
        convertedFrom('convertedContactId'),
      );
    }
    if (entity === 'opportunities') {
      approvals = byParent('approvals', 'opportunityId', id);
      pages.push(
        firstPage('tasks', { opportunityId: id, sort: 'dueAt' }),
        approvals,
        convertedFrom('convertedOpportunityId'),
      );
      if (record.companyId)
        pages.push(byParent('contacts', 'companyId', toText(record.companyId)));
    }
    const [{ data: history, total: historyTotal }] = await Promise.all([
      recordHistory(this, actor, entity, id, record, {}, approvals),
      ...pages,
    ]);
    for (const [child, field] of checks) {
      const row = await query
        .selectFrom(definitions[child].table)
        .select((eb) => [eb.fn.countAll().as('n')])
        .where(field, '=', id)
        .executeTakeFirst();
      const n = Number(row?.n ?? 0);
      if (n) blockers[child] = n;
    }
    // What deleting a contact would edit rather than block: the opportunities
    // that list it. Counted by reading, as the lists are JSON.
    const unlinks: Partial<Record<Entity, number>> = {};
    if (canDelete && entity === 'contacts') {
      for (const [child, table, field] of [
        ['opportunities', 'crmOpportunities', 'contacts'],
      ] as const) {
        const rows = await query
          .selectFrom(table)
          .select(field)
          .where('companyId', '=', record.companyId)
          .execute();
        const n = rows.filter((r) =>
          array(r[field]).some((v) =>
            typeof v === 'object' ? object(v).contactId === id : v === id,
          ),
        ).length;
        if (n) unlinks[child] = n;
      }
    }
    return {
      record,
      history,
      historyTotal,
      related,
      relatedTotals,
      blockers,
      unlinks,
      permissions: {
        edit: canEdit,
        delete: canDelete,
        editRefusal,
        deleteRefusal,
        approve:
          entity === 'approvals' &&
          array(record.approverIds).includes(actor.id) &&
          record.status === 'pending' &&
          (await capability(actor, 'approve')),
      },
    };
  }
  async save(
    actor: Actor,
    entity: Entity,
    raw: unknown,
    id?: string,
    tx?: QueryAdapter,
  ): Promise<CrmRecord> {
    if (!tx)
      return this.mutate(actor, (prepared, query) =>
        this.save(prepared, entity, raw, id, query),
      );
    const supplied = object(raw);
    const known = new Set(definitions[entity].fields.map((f) => f.key));
    if (holdsCustomFields(entity)) known.add('customFields');
    // Not a field of the form or the API (InputSchemas): the datasets that
    // name who decides a request the Approvals plugin does not hold.
    if (entity === 'approvals') known.add('approverId');
    if (Object.keys(supplied).some((f) => !known.has(f)))
      throw new CrmError('invalidInput');
    const access = await conditions(
      actor,
      entity,
      id ? 'update' : 'create',
      supplied,
    );
    assertFields(supplied, access);
    const previous = id
      ? await this.get(actor, entity, id, tx, 'update')
      : undefined;
    if (entity === 'leads' && previous?.status === 'converted')
      throw new CrmError('convertedReadOnly', 409);
    if (
      entity === 'approvals' &&
      previous &&
      (previous.ownerId !== actor.id ||
        !['draft', 'withdrawn'].includes(toText(previous.status)))
    )
      throw new CrmError('approvalLocked', 409);
    const settings = await this.settings(tx);
    const now = new Date().toISOString();

    const rules = writeRules[entity];
    const input: Row = {
      ownerId: actor.id,
      source: 'other',
      ...rules.defaults(settings),
      ...previous,
      ...supplied,
      id: id ?? randomUUID(),
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
      createdById: previous?.createdById ?? actor.id,
    };

    // A change to the custom fields names only the fields it sets; the
    // record keeps the rest (custom-fields.ts).
    if (holdsCustomFields(entity) && supplied.customFields !== undefined) {
      const merged = mergeCustomValues(
        customFieldsFor(await this.customFields(tx), entity),
        previous?.customFields,
        supplied.customFields,
      );
      if ('error' in merged)
        throw new CrmError(
          merged.error,
          400,
          merged.key ? `customFields.${merged.key}` : 'customFields',
        );
      input.customFields = Object.keys(merged.values).length
        ? merged.values
        : null;
    }

    const write = {
      service: this,
      actor,
      tx,
      entity,
      input,
      previous,
      supplied,
      settings,
      now,
    };
    await prepareWrite(write);
    const values = Object.fromEntries(
      fieldsFor(entity)
        .filter((key) => input[key] !== undefined)
        .map((key) => [key, input[key]]),
    );
    // An approval's status moves only through its actions
    // (CrmApprovals.approvalAction): an edit leaves it as it is, and a new
    // approval starts as a draft.
    if (entity === 'approvals') {
      delete values.status;
      if (!id) {
        values.status = 'draft';
        values.statusChangedAt = now;
      }
    }
    if (id) {
      const result = await tx
        .updateTable(definitions[entity].table)
        .set(encodeRow(values))
        .where('id', '=', id)
        .where('updatedAt', '=', previous!.updatedAt)
        .where((eb) => compileFilter(eb, access.scope))
        .execute();
      if (!result.updatedCount) throw new CrmError('conflict', 409);
    } else
      await tx
        .insertInto(definitions[entity].table)
        .values(encodeRow(values))
        .execute();

    await rules.afterWrite?.(write);
    await recordSave(write);
    await this.recordNotifications(tx, actor, entity, input, previous);
    return this.get(actor, entity, toText(input.id), tx);
  }
  async canReadFile(
    actor: Actor,
    id: string,
    query: QueryAdapter = this.database.query(),
  ): Promise<boolean> {
    const file = await query
      .selectFrom('crmFiles')
      .select('id')
      .where('id', '=', id)
      .executeTakeFirst();
    if (!file) return false;
    const upload = await query
      .selectFrom('crmFileUploads')
      .select('id')
      .where('id', '=', id)
      .where('ownerId', '=', actor.id)
      .executeTakeFirst();
    if (upload) return true;
    // A WhatsApp message's media: whoever may read its conversation.
    const message = await query
      .selectFrom('crmWaMessages')
      .select('id')
      .where('mediaFileId', '=', id)
      .executeTakeFirst();
    if (message && this.whatsappFileReadable)
      return this.whatsappFileReadable(actor, toText(message.id));
    for (const entity of entities) {
      let access;
      try {
        access = await conditions(actor, entity, 'read');
      } catch {
        continue;
      }
      if (!outputFields(entity, access).includes('attachments')) continue;
      const records = await query
        .selectFrom(definitions[entity].table)
        .select('attachments')
        .where((eb) => compileFilter(eb, access.scope))
        .execute();
      if (records.some((record) => array(record.attachments).includes(id)))
        return true;
    }
    // A file on a comment is read by whoever may read the comment's record.
    const comments = await query
      .selectFrom('crmHistory')
      .select(['entity', 'recordId', 'changes'])
      .where('action', '=', 'comment')
      .where(
        await jsonTextLike(
          this.database.connection(),
          'crmHistory',
          'changes',
          [`%${id}%`],
        ),
      )
      .execute();
    for (const comment of comments) {
      if (
        !array(object(jsonValue(comment.changes) ?? {}).attachments).includes(
          id,
        )
      )
        continue;
      try {
        await this.get(
          actor,
          asEntity(toText(comment.entity)),
          toText(comment.recordId),
          query,
        );
        return true;
      } catch {
        continue;
      }
    }
    return false;
  }
  async remove(
    actor: Actor,
    entity: Entity,
    id: string,
    tx?: QueryAdapter,
  ): Promise<void> {
    if (!tx)
      return this.mutate(actor, (prepared, query) =>
        this.remove(prepared, entity, id, query),
      );
    const access = await conditions(actor, entity, 'delete');
    const record = await this.get(actor, entity, id, tx, 'delete');
    if (entity === 'leads' && record.status === 'converted')
      throw new CrmError('convertedReadOnly', 409);
    // An approval stays with its applicant while it is theirs to change; an
    // administrator may remove one in any state (a mistaken or test request).
    if (
      entity === 'approvals' &&
      (record.ownerId !== actor.id ||
        !['draft', 'withdrawn'].includes(toText(record.status))) &&
      !(await capability(actor, 'manage', 'settings'))
    )
      throw new CrmError('approvalLocked', 409);
    for (const [child, field] of deletionChecks(entity))
      if (
        await tx
          .selectFrom(definitions[child].table)
          .select('id')
          .where(field, '=', id)
          .executeTakeFirst()
      )
        throw new CrmError('relatedRecords', 409);
    if (entity === 'contacts') {
      // Take the contact out of the lists that mention it, one history row
      // per record touched, and drop the converted lead's pointer to it.
      const now = new Date().toISOString();
      for (const [child, table, field] of [
        ['opportunities', 'crmOpportunities', 'contacts'],
      ] as const) {
        const rows = await tx
          .selectFrom(table)
          .select(['id', field])
          .where('companyId', '=', record.companyId)
          .execute();
        for (const row of rows) {
          const list = array(row[field]);
          const kept = list.filter((v) =>
            typeof v === 'object' ? object(v).contactId !== id : v !== id,
          );
          if (kept.length === list.length) continue;
          await tx
            .updateTable(table)
            .set({ [field]: JSON.stringify(kept), updatedAt: now })
            .where('id', '=', toText(row.id))
            .execute();
          await this.history(
            tx,
            actor,
            child,
            toText(row.id),
            'updated',
            undefined,
            undefined,
            { [field]: kept },
          );
        }
      }
      await tx
        .updateTable('crmLeads')
        .set({ convertedContactId: null })
        .where('convertedContactId', '=', id)
        .execute();
    }
    // A lead's tasks go with it, because a task must keep at least one
    // of lead/company/opportunity: clearing the lead from a task that has no
    // other link would leave a record that fails its own validation and can never
    // be saved again. Tasks with another anchor survive, unlinked.
    if (entity === 'opportunities')
      await tx
        .updateTable('crmLeads')
        .set({ convertedOpportunityId: null })
        .where('convertedOpportunityId', '=', id)
        .execute();
    if (
      entity === 'leads' ||
      entity === 'companies' ||
      entity === 'opportunities'
    ) {
      const own =
        entity === 'leads'
          ? 'leadId'
          : entity === 'companies'
            ? 'companyId'
            : 'opportunityId';
      const others = (['leadId', 'companyId', 'opportunityId'] as const).filter(
        (key) => key !== own,
      );
      const linked = await tx
        .selectFrom('crmTasks')
        .select(['id', 'leadId', 'companyId', 'opportunityId'])
        .where(own, '=', id)
        .execute();
      for (const task of linked) {
        const taskId = toText(task.id);
        if (others.some((key) => task[key])) {
          await tx
            .updateTable('crmTasks')
            .set({ [own]: null, updatedAt: new Date().toISOString() })
            .where('id', '=', taskId)
            .execute();
          await this.history(
            tx,
            actor,
            'tasks',
            taskId,
            'updated',
            undefined,
            undefined,
            { [own]: null },
          );
        } else {
          await tx.deleteFrom('crmTasks').where('id', '=', taskId).execute();
          await this.history(tx, actor, 'tasks', taskId, 'deleted');
        }
      }
    }
    // A task gone is told on each record it belonged to, by name: the
    // task's own history can no longer be read through it.
    if (entity === 'tasks')
      for (const [field, owner] of [
        ['leadId', 'leads'],
        ['companyId', 'companies'],
        ['opportunityId', 'opportunities'],
      ] as const)
        if (record[field])
          await this.history(
            tx,
            actor,
            owner,
            toText(record[field]),
            'taskDeleted',
            undefined,
            undefined,
            {
              taskId: id,
              name: record.name,

              dueAt: record.dueAt,
            },
          );
    await tx
      .deleteFrom(definitions[entity].table)
      .where('id', '=', id)
      .where((eb) => compileFilter(eb, access.scope))
      .execute();
    if (entity === 'leads' || entity === 'contacts')
      await this.whatsappRecords?.removed(tx, entity, id);
    // A company's signals (company-signals.ts) are its own: they go with it.
    if (entity === 'companies') {
      await tx.deleteFrom('crmSignals').where('companyId', '=', id).execute();
      await tx
        .deleteFrom('crmSignalChecks')
        .where('companyId', '=', id)
        .execute();
    }
    await this.history(tx, actor, entity, id, 'deleted');
  }

  history(...args: Parameters<typeof writeHistory>) {
    return writeHistory(...args);
  }
  addComment(...args: Parameters<CrmComments['addComment']>) {
    return this.comments.addComment(...args);
  }
  addCommentIn(...args: Parameters<CrmComments['addCommentIn']>) {
    return this.comments.addCommentIn(...args);
  }
  commentFiles(...args: Parameters<CrmComments['commentFiles']>) {
    return this.comments.commentFiles(...args);
  }
  editComment(...args: Parameters<CrmComments['editComment']>) {
    return this.comments.editComment(...args);
  }
  removeComment(...args: Parameters<CrmComments['removeComment']>) {
    return this.comments.removeComment(...args);
  }
  // A new lead turns working once something has been done with it: a task
  // of it completed, a comment written, mail exchanged (mail-timeline.ts).
  // Anything else leaves it as it is.
  async leadWorked(
    query: QueryAdapter,
    actor: Actor,
    leadId: string,
    now: string,
  ): Promise<void> {
    const lead = await query
      .selectFrom('crmLeads')
      .select('status')
      .where('id', '=', leadId)
      .executeTakeFirst();
    if (lead?.status !== 'new') return;
    await query
      .updateTable('crmLeads')
      .set({ status: 'working', updatedAt: now })
      .where('id', '=', leadId)
      .execute();
    await this.history(
      query,
      actor,
      'leads',
      leadId,
      'status',
      'new',
      'working',
    );
  }
  // Runs work once the current transaction has committed; a caller that
  // supplied its own transaction without a hook gets it run at once.
  afterCommit(actor: Actor, work: () => Promise<unknown>): void {
    if (actor.after) actor.after(() => work().then(() => undefined));
    else void work();
  }
  // Every message the CRM sends, as an in-app notification through
  // CrmProvider's `deliver` (the Notification plugin's notify()), once the
  // change that caused it has committed. Its key makes it once: a repeat
  // sends nothing more. None to whoever made the change, for a record that
  // is gone, or inside `quietly`.
  // These were workflows of the workflow plugin until the template stopped
  // enabling the plugin (1.0.0-beta.58), then rows of the CRM's own outbox
  // (crmOutbox) a pass sent every half minute until 1.0.0-beta.93; the
  // rules are the same.
  private async sendMessage(
    message: CrmMessage & { actorId: string },
  ): Promise<boolean> {
    if (quiet.getStore()) return false;
    if (!message.recipientId || message.recipientId === message.actorId)
      return false;
    const record = await this.database
      .query()
      .selectFrom(definitions[message.entity].table)
      .select('id')
      .where('id', '=', message.recordId)
      .executeTakeFirst();
    if (!record || !this.deliver) return false;
    const { actorId: _actorId, ...sent } = message;
    return this.deliver(sent);
  }
  // A withdrawal, to the approvers it waited on. The Approvals plugin tells
  // of a submission and a decision itself.
  async notifyApprovalWithdrawn(
    actor: Actor,
    record: CrmRecord,
  ): Promise<boolean> {
    const approvalId = toText(record.id);
    const recipients = await this.approvals.approversOf(approvalId);
    let sent = false;
    for (const recipientId of recipients)
      sent =
        (await this.sendMessage({
          entity: 'approvals',
          recordId: approvalId,
          recipientId,
          actorId: actor.id,
          event: 'withdrawn',
          key: `approval-notification:${approvalId}:withdrawn:${toText(record.updatedAt)}${recipients.length > 1 ? `:${recipientId}` : ''}`,
        })) || sent;
    return sent;
  }
  // A record changing hands, and a task's internal participants being
  // invited, removed, rescheduled or told of a cancellation.
  async notifyRecord(
    actor: Actor,
    entity: Entity,
    record: Row,
    recipientId: string,
    event: string,
  ): Promise<boolean> {
    const recordId = toText(record.id);
    return this.sendMessage({
      entity,
      recordId,
      recipientId,
      actorId: actor.id,
      event,
      key: `record-notification:${entity}:${recordId}:${event}:${recipientId}:${toText(record.updatedAt)}`,
    });
  }
  // A company signal (company-signals.ts), to someone who sells to the
  // company, once per signal and person.
  async notifySignal(
    companyId: string,
    signalId: string,
    recipientId: string,
  ): Promise<boolean> {
    return this.sendMessage({
      entity: 'companies',
      recordId: companyId,
      recipientId,
      actorId: 'system',
      event: 'signal',
      key: `signal:${signalId}:${recipientId}`,
    });
  }
  // A lead entering the lead pool (lead-pool.ts), to the owner it had:
  // `pooled` once it is there (recalled, or released by someone else),
  // `poolSoon` the day before the daily recall takes it. `round` makes the
  // message once: when it entered the pool, or the quiet spell warned of.
  async notifyPool(
    leadId: string,
    recipientId: string,
    event: 'pooled' | 'poolSoon',
    actorId: string,
    round: string,
  ): Promise<boolean> {
    return this.sendMessage({
      entity: 'leads',
      recordId: leadId,
      recipientId,
      actorId,
      event,
      key: `lead-pool:${leadId}:${event}:${recipientId}:${round}`,
    });
  }
  // A task about to start, to its owner and each internal participant; the
  // key is the reminder's identity, so a scan that sees the same task again
  // queues nothing new.
  async remindTask(task: Row, recipientId: string): Promise<boolean> {
    const taskId = toText(task.id);
    const dueAt = toText(task.dueAt);
    return this.sendMessage({
      entity: 'tasks',
      recordId: taskId,
      recipientId,
      actorId: 'system',
      event: 'starting',
      key: `task:${taskId}:${dueAt}:${recipientId}`,
    });
  }
  private async recordNotifications(
    query: QueryAdapter,
    actor: Actor,
    entity: Entity,
    record: Row,
    previous?: Row,
  ): Promise<void> {
    // Only a change of hands is worth a message; edits to a record by
    // someone else are visible in its history and were noise as alerts.
    // Each message is sent once this transaction has committed; a
    // message to whoever made the change is not sent.
    const messages: [string, string][] = [];
    if (record.ownerId && previous?.ownerId !== record.ownerId)
      messages.push([toText(record.ownerId), 'assigned']);
    if (entity === 'tasks') {
      const before = array(previous?.internalParticipants);
      const after = array(record.internalParticipants);
      const cancelled = record.status === 'cancelled';
      const newlyCancelled = cancelled && previous?.status !== 'cancelled';
      const rescheduled = !cancelled && record.dueAt !== previous?.dueAt;
      for (const user of new Set([...before, ...after])) {
        const event = !after.includes(user)
          ? 'removed'
          : !before.includes(user)
            ? 'invited'
            : newlyCancelled
              ? 'cancelled'
              : rescheduled
                ? 'rescheduled'
                : '';
        if (event) messages.push([toText(user), event]);
      }
    }
    const saved = await query
      .selectFrom(definitions[entity].table)
      .select(['id', 'updatedAt'])
      .where('id', '=', record.id)
      .executeTakeFirst();
    for (const [recipientId, event] of messages)
      if (recipientId && recipientId !== actor.id)
        this.afterCommit(actor, () =>
          this.notifyRecord(
            actor,
            entity,
            { ...record, updatedAt: saved?.updatedAt ?? record.updatedAt },
            recipientId,
            event,
          ),
        );
  }
}
