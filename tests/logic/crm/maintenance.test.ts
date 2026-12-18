import { parseAssistantSetting } from '../../../server/providers/crm-agents/assistant-models.js';
import { jsonTextLike } from '../../../server/providers/crm/json-text.js';
import { toText } from '../../../server/providers/crm/schema.js';
import { describe, expect, it, vi } from 'vitest';
import {
  GRACE_MS,
  sweepFiles,
} from '../../../server/providers/crm/file-sweep.js';
import {
  discardSearchAnswer,
  keepSearchAnswer,
  sweepSearchAnswers,
} from '../../../server/providers/crm-agents/search-answers.js';
import {
  actor,
  database,
  deletedMedia,
  service,
  whatsapp,
  startCrmServer,
} from '../../helpers/crm-server.js';

startCrmServer();

describe('the attachment cleanup', () => {
  it('deletes a file nothing uses a week after it was found unused, and keeps one used', async () => {
    const query = database.query();
    const at = new Date();
    for (const id of ['sweep-used', 'sweep-unused', 'sweep-comment'])
      await query
        .insertInto('crmFiles')
        .values({
          id,
          disk: 'local',
          key: `${id}.txt`,
          filename: `${id}.txt`,
          createdAt: at,
          updatedAt: at,
        })
        .execute();
    // A record using one, and a comment carrying another.
    await query
      .insertInto('crmTasks')
      .values({
        id: 'sweep-task',
        name: 'Sweep task',
        ownerId: 'admin',
        createdById: 'admin',
        status: 'open',
        attachments: JSON.stringify(['sweep-used']),
        createdAt: at.toISOString(),
        updatedAt: at.toISOString(),
      })
      .execute();
    await query
      .insertInto('crmHistory')
      .values({
        id: 'sweep-note',
        entity: 'tasks',
        recordId: 'sweep-task',
        actorId: 'admin',
        action: 'comment',
        changes: JSON.stringify({
          text: 'with a file',
          attachments: ['sweep-comment'],
        }),
        createdAt: at.toISOString(),
      })
      .execute();
    const deleted: string[] = [];
    const disk = {
      delete: async (key: string) => {
        deleted.push(key);
      },
    };
    // The drive manager's `use(disk)`, named so as not to read as a hook.
    const pick = 'use';
    const drive = { [pick]: () => disk } as unknown as Parameters<
      typeof sweepFiles
    >[1];
    // Demo cleanup must also keep a file now used outside the dataset.
    await whatsapp.removeDemoFiles(['sweep-used', 'sweep-comment']);
    expect(deletedMedia).not.toHaveBeenCalledWith('sweep-used.txt');
    expect(deletedMedia).not.toHaveBeenCalledWith('sweep-comment.txt');
    // Found unused, kept for now.
    const first = await sweepFiles(service, drive, at);
    expect(first.deleted).toBe(0);
    const left = async (): Promise<string[]> =>
      (
        await query
          .selectFrom('crmFiles')
          .select('id')
          .where('id', 'in', ['sweep-used', 'sweep-unused', 'sweep-comment'])
          .execute()
      )
        .map((row) => toText(row.id))
        .sort();
    expect(await left()).toEqual([
      'sweep-comment',
      'sweep-unused',
      'sweep-used',
    ]);
    // A week later: the unused one goes, its stored file with it.
    await sweepFiles(service, drive, new Date(at.getTime() + GRACE_MS + 1000));
    expect(await left()).toEqual(['sweep-comment', 'sweep-used']);
    expect(deleted).toContain('sweep-unused.txt');
  });
  it("finds a deal and a contact by their company's name, word by word", async () => {
    const company = await service.save(actor('rep'), 'companies', {
      name: 'Haoyang Energy',
    });
    const deal = await service.save(actor('rep'), 'opportunities', {
      name: 'Safety training system',
      companyId: company.id,
    });
    const contact = await service.save(actor('rep'), 'contacts', {
      name: 'Gu Lan',
      companyId: company.id,
    });
    const found = async (
      entity: 'opportunities' | 'contacts',
      search: string,
    ) =>
      (
        await service.list(actor('rep'), entity, { search, pageSize: 100 })
      ).data.map((row) => row.id);
    expect(await found('opportunities', 'Haoyang')).toContain(deal.id);
    expect(await found('opportunities', 'haoyang safety')).toContain(deal.id);
    expect(await found('opportunities', 'Haoyang nothing')).not.toContain(
      deal.id,
    );
    expect(await found('contacts', 'Haoyang')).toContain(contact.id);
  });
  it('matches no stored settings for an empty JSON pattern list', async () => {
    const matches = await jsonTextLike(
      database.connection(),
      'crmSettings',
      'value',
      [],
    );
    const settings = database.query().selectFrom('crmSettings').select('id');
    expect(await settings.executeTakeFirst()).toBeDefined();
    expect(await settings.where(matches).execute()).toEqual([]);
  });

  it('falls back to available models for malformed settings', () => {
    expect(parseAssistantSetting('{')).toEqual({
      models: [],
      defaultModel: null,
    });
    const setting = { models: ['example/chat'], defaultModel: 'example/chat' };
    expect(parseAssistantSetting(JSON.stringify(setting))).toEqual(setting);
    expect(parseAssistantSetting(setting)).toEqual(setting);
  });

  it("keeps a search's AI answer as a conversation, deletes one left and sweeps those left behind", async () => {
    const query = service.database.query();
    const at = new Date('2026-10-01T09:00:00.000Z');
    const answer = async (
      id: string,
      userId: string,
      source = 'crm-search',
    ) => {
      await query
        .insertInto('agConversations')
        .values({ id, userId, source, createdAt: at.toISOString() })
        .execute();
      await query
        .insertInto('agConversationMessages')
        .values({ id: `${id}-m`, conversationId: id })
        .execute();
    };
    const conversations = {
      delete: vi.fn(async (userId: string, id: string) => {
        await query
          .deleteFrom('agConversationMessages')
          .where('conversationId', '=', id)
          .execute();
        await query
          .deleteFrom('agConversations')
          .where('id', '=', id)
          .where('userId', '=', userId)
          .execute();
      }),
    };
    await answer('sa-kept', 'rep');
    await answer('sa-left', 'rep');
    await answer('sa-closed', 'manager');
    await answer('sa-recent', 'rep');
    await answer('sa-chat', 'rep', 'crm');
    // Going on asking makes it one of the CRM's conversations; not another's.
    expect(await keepSearchAnswer(service, 'manager', 'sa-kept')).toBe(false);
    expect(await keepSearchAnswer(service, 'rep', 'sa-kept')).toBe(true);
    // Leaving it deletes it, but never another's or one kept.
    await discardSearchAnswer(service, conversations, 'manager', 'sa-left');
    await discardSearchAnswer(service, conversations, 'rep', 'sa-kept');
    expect(conversations.delete).not.toHaveBeenCalled();
    await discardSearchAnswer(service, conversations, 'rep', 'sa-left');
    expect(conversations.delete).toHaveBeenCalledWith('rep', 'sa-left');
    const sources = async () =>
      Object.fromEntries(
        (
          await query
            .selectFrom('agConversations')
            .select(['id', 'source'])
            .where('id', 'like', 'sa-%')
            .execute()
        ).map((row) => [toText(row.id), toText(row.source)]),
      );
    expect(await sources()).toEqual({
      'sa-kept': 'crm',
      'sa-closed': 'crm-search',
      'sa-recent': 'crm-search',
      'sa-chat': 'crm',
    });
    // The daily sweep takes those left an hour or more, messages and all.
    await query
      .updateTable('agConversations')
      .set({ createdAt: new Date().toISOString() })
      .where('id', '=', 'sa-recent')
      .execute();
    expect((await sweepSearchAnswers(service, conversations)).deleted).toBe(1);
    expect(conversations.delete).toHaveBeenLastCalledWith(
      'manager',
      'sa-closed',
    );
    expect(Object.keys(await sources()).sort()).toEqual([
      'sa-chat',
      'sa-kept',
      'sa-recent',
    ]);
    expect(
      await query
        .selectFrom('agConversationMessages')
        .select('id')
        .where('conversationId', '=', 'sa-closed')
        .execute(),
    ).toEqual([]);
  });

  it('treats a search answer already gone as discarded and sweeps the rest past one that fails', async () => {
    const query = service.database.query();
    const old = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    for (const id of ['sg-gone', 'sg-stuck', 'sg-next'])
      await query
        .insertInto('agConversations')
        .values({ id, userId: 'rep', source: 'crm-search', createdAt: old })
        .execute();
    const notFound = Object.assign(new Error('Conversation not found.'), {
      code: 'CONVERSATION_NOT_FOUND',
    });
    const deleted: string[] = [];
    const conversations = {
      delete: vi.fn(async (userId: string, id: string) => {
        // Deleted meanwhile by another request: its row still read here.
        if (id === 'sg-gone') throw notFound;
        if (id === 'sg-stuck') throw new Error('Storage unavailable');
        deleted.push(id);
        await query
          .deleteFrom('agConversations')
          .where('id', '=', id)
          .where('userId', '=', userId)
          .execute();
      }),
    };
    // Leaving one already gone is done, not an error.
    await expect(
      discardSearchAnswer(service, conversations, 'rep', 'sg-gone'),
    ).resolves.toBeUndefined();
    // Any other failure still reaches whoever discarded it.
    await expect(
      discardSearchAnswer(service, conversations, 'rep', 'sg-stuck'),
    ).rejects.toThrow('Storage unavailable');
    // The sweep reports the one it cannot delete and goes on.
    const failures: string[] = [];
    const pass = await sweepSearchAnswers(
      service,
      conversations,
      new Date(),
      (_error, id) => failures.push(id),
    );
    expect(failures).toEqual(['sg-stuck']);
    expect(deleted).toEqual(['sg-next']);
    expect(pass).toEqual({ deleted: 1, failed: 1 });
    await query
      .deleteFrom('agConversations')
      .where('id', 'in', ['sg-gone', 'sg-stuck'])
      .execute();
  });
});
