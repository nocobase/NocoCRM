// @vitest-environment node

import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { I18nRuntime } from '@nocobase/i18n';
import { ServiceContainer } from '@nocobase/service-provider';
import {
  NotificationTemplateRegistry,
  notificationTemplateRegistryToken,
} from '@nocobase/app-plugin-notification/server';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { notificationLocales } from '../../server/locales/crm-notifications/index.js';
import {
  crmNotificationContent,
  crmNotificationLabels,
} from '../../server/providers/crm/notification-content.js';
import {
  crmNotificationTemplateIds,
  registerCrmNotificationTemplates,
} from '../../server/providers/crm/notification-templates.js';
import { createStandaloneAppTest } from '../helpers/standalone-app.js';

// The CRM's notifications as notification kinds
// (server/providers/crm/notification-templates.ts), which CrmProvider's
// deliver sends with notify(): each requires the in-app channel, renders a
// send's data and its synthetic preview through one builder, and only an
// administrator may read the directory.

const languages = Object.keys(notificationLocales);

async function directory(): Promise<{
  registry: NotificationTemplateRegistry;
  runtime: I18nRuntime;
  release: () => void;
}> {
  const runtime = new I18nRuntime({
    defaultLocale: 'en-US',
    locales: languages,
  });
  runtime.registry.register('crm-notifications', notificationLocales);
  await runtime.init();
  // The configured in-app channel, as the Notification plugin lists it.
  const registry = new NotificationTemplateRegistry({
    channelsOfTypes: (types) =>
      types.includes('in-app')
        ? [{ name: 'inbox', type: 'in-app', configured: true, enabled: true }]
        : [],
  });
  const container = new ServiceContainer();
  container.instance(notificationTemplateRegistryToken, registry);
  const release = registerCrmNotificationTemplates({
    container,
    i18n: runtime,
  });
  if (!release) throw new Error('Expected the CRM templates to register');
  return { registry, runtime, release };
}

describe('the CRM notification templates', () => {
  it('registers a kind for every message the CRM sends, the in-app channel required', async () => {
    const { registry, release } = await directory();
    expect(registry.list().map((item) => item.id)).toEqual(
      crmNotificationTemplateIds,
    );
    expect(crmNotificationTemplateIds).toEqual([
      'crm.record-assigned',
      'crm.lead-pool-soon',
      'crm.lead-pooled',
      'crm.task-invited',
      'crm.task-removed',
      'crm.task-cancelled',
      'crm.task-rescheduled',
      'crm.task-starting',
      'crm.comment-mentioned',
      'crm.comment-replied',
      'crm.company-signal',
      'crm.approval-withdrawn',
    ]);
    for (const item of registry.list()) {
      expect(item.contributor).toBe('crm');
      expect(item.locales).toEqual(languages);
      expect(item.locales[0]).toBe('en-US');
      expect(item.channels).toEqual([
        { name: 'inbox', type: 'in-app', configured: true, enabled: true },
      ]);
      expect(registry.kind(item.id)?.policies).toEqual([
        { type: 'in-app', policy: 'required', adjustable: false },
      ]);
    }
    // The inbox filters by these.
    expect(
      [...new Set(registry.list().map((item) => item.categoryKey))].sort(),
    ).toEqual([
      'approvalFlows',
      'comments',
      'company-signals',
      'records',
      'tasks',
    ]);
    release();
    expect(registry.list()).toEqual([]);
  });

  it('previews each template from synthetic records in English and Chinese', async () => {
    const { registry, release } = await directory();
    for (const id of crmNotificationTemplateIds)
      for (const locale of ['en-US', 'zh-CN']) {
        const preview = await registry.preview(id, locale);
        expect(preview, `${id} ${locale}`).toMatchObject({
          synthetic: true,
          effectiveLocale: locale,
        });
        const { content, definition } = preview!;
        expect(content.title, `${id} ${locale}`).not.toBe('');
        expect(content.title).not.toContain('{{');
        expect(content.title).not.toMatch(/^titles\./);
        expect(content.body).not.toContain('{{');
        // The made-up records, named in the preview's language.
        expect(content.body).toMatch(
          locale === 'en-US' ? /Example|Sample/ : /示例/,
        );
        expect(definition.body).toBe('{{name}}');
        expect(definition.title).not.toMatch(/^titles\./);
      }
    // The exact wording the inbox shows.
    expect(
      (await registry.preview('crm.record-assigned', 'en-US'))?.content,
    ).toEqual({
      title: 'Lead assigned to you',
      body: 'Avery Sample / Example Trading Co.',
    });
    expect(
      (await registry.preview('crm.record-assigned', 'zh-CN'))?.content,
    ).toEqual({
      title: '线索已分配给你',
      body: '张示例 / 示例贸易有限公司',
    });
    expect(
      (await registry.preview('crm.record-assigned', 'en-US'))?.definition,
    ).toEqual({ title: '{{entity}} assigned to you', body: '{{name}}' });
    expect(
      (await registry.preview('crm.comment-mentioned', 'en-US'))?.content,
    ).toEqual({
      title: 'Someone mentions you in an opportunity',
      body: 'Example Trading Co. / Sample renewal',
    });
    expect(
      (await registry.preview('crm.approval-withdrawn', 'zh-CN'))?.content,
    ).toEqual({ title: '审批已撤回', body: '示例折扣申请' });
    // A language the messages are not written in shows the first, English.
    expect(await registry.preview('crm.task-starting', 'xx-XX')).toMatchObject({
      effectiveLocale: 'en-US',
      content: { title: 'Task coming up' },
    });
    release();
  });

  it("renders a send's data in the recipient's language, as the preview does", async () => {
    const { registry, release } = await directory();
    const kind = registry.kind('crm.task-starting');
    expect(
      await kind?.render('zh-CN', { entity: 'tasks', name: '即将开始的会议' }),
    ).toMatchObject({ title: '任务时间快到了', body: '即将开始的会议' });
    expect(
      await registry
        .kind('crm.record-assigned')
        ?.render('en-US', { entity: 'leads', name: 'Avery Sample / Example' }),
    ).toEqual({
      title: 'Lead assigned to you',
      body: 'Avery Sample / Example',
    });
    release();
  });

  it('uses the nominative in German assignment previews and deliveries', async () => {
    const { registry, release } = await directory();
    const id = 'crm.record-assigned';
    expect((await registry.preview(id, 'de-DE'))?.content.title).toBe(
      'Ihnen wurde ein Lead zugewiesen',
    );
    for (const [entity, subject] of Object.entries({
      leads: 'ein Lead',
      companies: 'ein Unternehmen',
      contacts: 'ein Kontakt',
      opportunities: 'eine Verkaufschance',
      tasks: 'eine Aufgabe',
      approvals: 'eine Genehmigung',
    })) {
      expect(
        await registry.kind(id)?.render('de-DE', { entity, name: 'Sample' }),
      ).toEqual({
        title: `Ihnen wurde ${subject} zugewiesen`,
        body: 'Sample',
      });
    }
    release();
  });

  it('agrees the participle with the object in Brazilian Portuguese assignments', async () => {
    const { registry, release } = await directory();
    const id = 'crm.record-assigned';
    expect((await registry.preview(id, 'pt-BR'))?.content.title).toBe(
      'Lead atribuído a você',
    );
    for (const [entity, title] of Object.entries({
      leads: 'Lead atribuído a você',
      companies: 'Empresa atribuída a você',
      contacts: 'Contato atribuído a você',
      opportunities: 'Oportunidade atribuída a você',
      tasks: 'Tarefa atribuída a você',
      approvals: 'Aprovação atribuída a você',
    })) {
      expect(
        await registry.kind(id)?.render('pt-BR', { entity, name: 'Sample' }),
      ).toEqual({ title, body: 'Sample' });
    }
    release();
  });

  it('keeps the German dative after in and zu', async () => {
    const { runtime, release } = await directory();
    await runtime.ensureLocaleLoaded('de-DE');
    const t = runtime.getFixedT('crm-notifications', 'de-DE');
    for (const [event, title] of Object.entries({
      mentioned: 'Jemand erwähnt Sie in einem Unternehmen',
      replied: 'Neue Antwort in einem Unternehmen',
      signal: 'Neuigkeiten zu einem Unternehmen',
      whatsapp: 'Neue WhatsApp-Nachricht zu einem Unternehmen',
    })) {
      const labels = crmNotificationLabels(t, 'companies', event);
      expect(crmNotificationContent(t, event, labels, 'Sample').title).toBe(
        title,
      );
    }
    release();
  });

  it('preserves the original wording for every other event and locale', async () => {
    const { runtime, release } = await directory();
    const events = Object.keys((await notificationLocales['en-US']()).titles);
    const entities = Object.keys(
      (await notificationLocales['en-US']()).entities,
    );
    for (const locale of languages) {
      await runtime.ensureLocaleLoaded(locale);
      const t = runtime.getFixedT('crm-notifications', locale);
      for (const event of events) {
        for (const entity of entities) {
          if (['de-DE', 'pt-BR'].includes(locale) && event === 'assigned')
            continue;
          // The delivery pass's inline wording until the builder was shared.
          const title = t(`titles.${event}`, {
            entity: t(`entities.${entity}`),
            record: t(`records.${entity}`),
          });
          expect(
            crmNotificationContent(
              t,
              event,
              crmNotificationLabels(t, entity, event),
              'Quinn Sample / Example & Sons',
            ),
          ).toEqual({
            title,
            body: t('body', { title, name: 'Quinn Sample / Example & Sons' }),
          });
        }
        // A WhatsApp conversation linked to no record.
        const bare = t(`titles.${event}`);
        expect(crmNotificationContent(t, event, undefined, 'Sample')).toEqual({
          title: bare,
          body: t('body', { title: bare, name: 'Sample' }),
        });
      }
    }
    release();
  });
});

const test = createStandaloneAppTest({
  config: {
    spa: {
      indexPath: fileURLToPath(new URL('../../index.html', import.meta.url)),
    },
    auth: { secret: 'notification-template-test-secret-at-least-32-chars' },
    // The CRM's in-app Channel, and a local sender of its own that is never
    // used here.
    notification: {
      channels: {
        inbox: { type: 'in-app' },
        'system-email': {
          type: 'smtp',
          host: 'localhost',
          port: 465,
          secure: true,
          auth: { user: 'test@example.test', pass: 'test-private-password' },
          from: 'test@example.test',
        },
      },
    },
  },
});

// The Notification plugin's directory of kinds (`/api/notifications/kinds`,
// `/api/notifications/templates` until template 2.0.0-beta.7), the same
// registry the CRM registers its templates in.
test('lists and previews for an administrator and refuses everyone else', async ({
  testApp,
  request,
}) => {
  const page = await testApp.fetch(
    new Request(`http://localhost${testApp.publicBasePath}/`),
  );
  expect(page.status).toBe(200);
  const html = await page.text();
  expect(html).not.toContain('test-private-password');

  expect((await request('/notifications/kinds')).status).toBe(401);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const list = await admin.fetch('/notifications/kinds');
  expect(list.status).toBe(200);
  const body = (await list.json()) as {
    data: { id: string; channels: unknown[] }[];
    meta: { total: number };
  };
  expect(JSON.stringify(body)).not.toContain('test-private-password');
  const ids = body.data.map((item) => item.id);
  expect(ids).toEqual(expect.arrayContaining([...crmNotificationTemplateIds]));
  // The Users plugin's invitation registers itself.
  expect(ids).toContain('users.invitation');
  expect(body.meta.total).toBe(body.data.length);
  // The configured in-app channel, which the kind requires.
  expect(
    body.data.find((item) => item.id === 'crm.approval-withdrawn')?.channels,
  ).toEqual([
    expect.objectContaining({
      name: 'inbox',
      type: 'in-app',
      configured: true,
      enabled: true,
    }),
  ]);
  const filtered = (await (
    await admin.fetch('/notifications/kinds?category=Approvals')
  ).json()) as { data: { id: string }[] };
  expect(filtered.data.map((item) => item.id)).toEqual([
    'crm.approval-withdrawn',
    // The Approvals plugin's, which tells of the rest of a deal's approval.
    'approvalFlows.todo',
    'approvalFlows.cc',
    'approvalFlows.approved',
    'approvalFlows.rejected',
    'approvalFlows.returned',
    'approvalFlows.terminated',
  ]);
  // One group on the settings page, which groups by the category's text.
  const category = (id: string) =>
    (body.data.find((item) => item.id === id) as { category?: unknown })
      .category;
  expect(category('crm.approval-withdrawn')).toEqual(
    category('approvalFlows.todo'),
  );
  expect(
    (await admin.fetch('/notifications/kinds/crm.task-starting')).status,
  ).toBe(200);

  const logsBefore = await (await admin.fetch('/notifications/logs')).json();
  const preview = (locale: string) => ({
    method: 'POST',
    headers: {
      origin: 'http://localhost',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ locale }),
  });
  for (const id of crmNotificationTemplateIds)
    for (const locale of ['en-US', 'zh-CN']) {
      const response = await admin.fetch(
        `/notifications/kinds/${id}/preview`,
        preview(locale),
      );
      expect(response.status, `${id} ${locale}`).toBe(200);
      const { data } = (await response.json()) as {
        data: { synthetic: boolean; content: { title: string } };
      };
      expect(data.synthetic).toBe(true);
      expect(data.content.title).not.toContain('{{');
    }
  const signal = (await (
    await admin.fetch(
      '/notifications/kinds/crm.company-signal/preview',
      preview('zh-CN'),
    )
  ).json()) as { data: { content: unknown } };
  expect(signal.data.content).toEqual({
    title: '公司有新动态',
    body: '示例贸易有限公司',
  });
  // Previewing sends nothing.
  expect(await (await admin.fetch('/notifications/logs')).json()).toEqual(
    logsBefore,
  );

  // A person with no administrator grant: Member only.
  const member = {
    name: 'Synthetic template viewer',
    username: 'templateviewer',
    email: 'templateviewer@example.test',
    password: 'Synthetic-template-viewer-943!',
    roleScopes: { app: ['member'] },
  };
  const created = await admin.fetch('/users', {
    method: 'POST',
    headers: {
      origin: 'http://localhost',
      'content-type': 'application/json',
      'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
    },
    body: JSON.stringify(member),
  });
  expect(created.status).toBe(201);
  const restricted = await signIn(testApp, {
    username: member.username,
    password: member.password,
  });
  for (const endpoint of [
    '',
    '/crm.record-assigned',
    '/crm.record-assigned/preview',
  ]) {
    const response = await restricted.fetch(
      `/notifications/kinds${endpoint}`,
      endpoint.endsWith('/preview') ? preview('en-US') : undefined,
    );
    expect(response.status, `templates${endpoint}`).toBe(403);
  }
});
