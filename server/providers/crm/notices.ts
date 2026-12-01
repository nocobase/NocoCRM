import type { Row } from '@nocobase/db';
import type { Actor } from './authorization.js';
import { asEntity, toText } from './schema.js';
import { crmNotificationEventOf } from './notification-templates.js';
import type { CrmService } from './service.js';
import { jsonValue } from './values.js';

// What the CRM knows about the in-app notifications it sent a reader, for the
// inbox's detail (the template's InboxSource `notices`): each by its
// notification's id, what happened, on which record, when, and, for a
// comment that mentioned the reader or a reply in a thread they wrote in, the
// comment itself and the comment its thread hangs from. A notification sent
// with notify() (since 1.0.0-beta.93, CrmProvider's deliver) says so itself
// in the in-app plugin's item: its kind the event, its route target the
// record, its source a comment's id. One sent before by the CRM's former
// outbox is read from that outbox's row, which also names who caused it. A
// notification is the reader's alone, and the comment is given only while
// they may still read the record.

export interface CrmNotice {
  notificationId: string;
  source: 'crm';
  kind: 'info';
  type: string;
  subject: { type: string; id: string; label: null };
  decisionKey: null;
  data: Row;
  count: 1;
  resolvedAt: null;
  outcome: null;
}

// The comment a mention or a reply notification is about: the last part of
// its outbox row's id, the key it was queued under (CrmService.mentioned,
// addComment).
const COMMENT_EVENTS = new Set(['mentioned', 'replied']);

export async function noticesOf(
  service: CrmService,
  actor: Actor,
  notificationIds: readonly string[],
): Promise<CrmNotice[]> {
  const ids = [...new Set(notificationIds.filter(Boolean))].slice(0, 200);
  if (!ids.length) return [];
  const query = service.database.query();
  const rows = await query
    .selectFrom('crmOutbox')
    .selectAll()
    .where('recipientId', '=', actor.id)
    .where('notificationId', 'in', ids)
    .execute();
  const notices: CrmNotice[] = [];
  for (const row of rows) {
    const entity = toText(row.entity);
    const recordId = toText(row.recordId);
    const event = toText(row.event);
    let actorId = row.actorId ? toText(row.actorId) : null;
    const comment = COMMENT_EVENTS.has(event)
      ? await commentOf(
          service,
          actor,
          entity,
          recordId,
          toText(row.id).split(':').at(-1) ?? '',
        )
      : null;
    // A row queued before the actor was kept: the comment's author.
    if (comment && !actorId) actorId = comment.authorId;
    notices.push({
      notificationId: toText(row.notificationId),
      source: 'crm',
      kind: 'info',
      type: event,
      subject: { type: entity, id: recordId, label: null },
      decisionKey: null,
      data: {
        entity,
        recordId,
        actorId,
        at: toText(row.createdAt),
        comment: comment && withoutAuthor(comment),
      },
      count: 1,
      resolvedAt: null,
      outcome: null,
    });
  }
  // Any other is the reader's in-app item, whose route target names the
  // record: one sent with notify() says the rest itself; one the outbox no
  // longer holds (sent before its id was recorded, or its row removed with a
  // demo dataset) is known by the record alone.
  const known = new Set(notices.map((notice) => notice.notificationId));
  const rest = ids.filter((id) => !known.has(id));
  if (rest.length) {
    // Without the in-app plugin's table, they stay plain notifications.
    const items = await query
      .selectFrom('notificationInAppItems')
      .select([
        'notificationId',
        'target',
        'createdAt',
        'kind',
        'sourceType',
        'sourceId',
      ])
      .where('userId', '=', actor.id)
      .where('notificationId', 'in', rest)
      .execute()
      .catch(() => []);
    for (const item of items) {
      const target = (jsonValue(item.target) ?? {}) as Row;
      // A record's page, /<entity>/<id>, or /crm/<entity>/<id> as a notice
      // sent before 2026-10-19 names it.
      const match = /^(?:\/crm)?\/([a-z]+)\/([^/?#]+)/.exec(
        toText(target.path),
      );
      if (!match || !CRM_ENTITIES.has(match[1] ?? '')) continue;
      const entity = match[1] ?? '';
      const recordId = match[2] ?? '';
      const comment =
        item.sourceType === 'crm.comment'
          ? await commentOf(
              service,
              actor,
              entity,
              recordId,
              toText(item.sourceId),
            )
          : null;
      notices.push({
        notificationId: toText(item.notificationId),
        source: 'crm',
        kind: 'info',
        type: crmNotificationEventOf(toText(item.kind)) ?? '',
        subject: { type: entity, id: recordId, label: null },
        decisionKey: null,
        data: {
          entity,
          recordId,
          actorId: comment?.authorId ?? null,
          at: toText(item.createdAt),
          comment: comment && withoutAuthor(comment),
        },
        count: 1,
        resolvedAt: null,
        outcome: null,
      });
    }
  }
  return notices;
}

const CRM_ENTITIES = new Set([
  'leads',
  'opportunities',
  'companies',
  'contacts',
  'tasks',
  'approvals',
]);

interface NoticeComment {
  id: string;
  thread: string;
  text: string;
  files: number;
  reply: boolean;
  authorId: string;
}

const withoutAuthor = ({ authorId: _author, ...comment }: NoticeComment) =>
  comment;

// The comment a mention or a reply notification is about, with the comment
// its thread hangs from (the timeline lists threads by it), while the reader
// may still read the record; none for a deleted comment.
async function commentOf(
  service: CrmService,
  actor: Actor,
  entity: string,
  recordId: string,
  commentId: string,
): Promise<NoticeComment | null> {
  try {
    await service.get(actor, asEntity(entity), recordId);
  } catch {
    // A record the reader may no longer read: said without the comment.
    return null;
  }
  const query = service.database.query();
  const entry = await query
    .selectFrom('crmHistory')
    .select(['id', 'changes', 'actorId', 'createdAt', 'replyToId'])
    .where('id', '=', commentId)
    .where('recordId', '=', recordId)
    .where('action', '=', 'comment')
    .executeTakeFirst();
  if (!entry) return null;
  const changes = (jsonValue(entry.changes) ?? {}) as Row;
  // A reply may answer another reply.
  let thread = toText(entry.id);
  let parent = entry.replyToId ? toText(entry.replyToId) : '';
  for (let step = 0; parent && step < 20; step += 1) {
    thread = parent;
    const up = await query
      .selectFrom('crmHistory')
      .select(['replyToId'])
      .where('id', '=', parent)
      .executeTakeFirst();
    parent = up?.replyToId ? toText(up.replyToId) : '';
  }
  if (changes.deleted) return null;
  return {
    id: toText(entry.id),
    thread,
    text: toText(changes.text ?? ''),
    files: Array.isArray(changes.attachments) ? changes.attachments.length : 0,
    reply: Boolean(entry.replyToId),
    authorId: toText(entry.actorId),
  };
}
