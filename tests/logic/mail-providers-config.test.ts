// @vitest-environment node

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { AppConfig, defaultAppConfigs } from '@nocobase/app-server/config';
import mail from '../../server/config/mail.js';

// The CRM brings no mailbox servers of its own (server/config/mail.ts), only
// the demo's; config.yml and System settings › Mail add the ones people
// connect to.
async function load(yaml?: string): Promise<AppConfig> {
  const defaults = defaultAppConfigs({ mail });
  const config = new AppConfig();
  const directory = await mkdtemp(path.join(os.tmpdir(), 'mail-providers-'));
  try {
    if (yaml) {
      const file = path.join(directory, 'config.yml');
      await writeFile(file, yaml);
      config.loadFile(file);
    }
    await config.loadAll();
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
  config.mergeDefaults(defaults({} as never));
  config.defineSections(defaults.sections!);
  return config;
}

it("offers only the demo's mailboxes without configuration", async () => {
  const config = await load();
  expect(await config.validate()).toEqual([]);
  expect(config.get('mail.providers')).toEqual({
    'crm-demo': { type: 'crm-demo' },
  });
});

it("adds config.yml's servers beside them", async () => {
  const config = await load(
    [
      'mail:',
      '  providers:',
      '    company-mail:',
      '      type: imap-smtp',
      '      imap: { host: imap.example.test, port: 993, secure: true }',
      '      smtp: { host: smtp.example.test, port: 465, secure: true }',
      '',
    ].join('\n'),
  );
  expect(await config.validate()).toEqual([]);
  const providers =
    config.get<Record<string, Record<string, unknown>>>('mail.providers');
  expect(Object.keys(providers).sort()).toEqual(['company-mail', 'crm-demo']);
  expect(providers['company-mail']?.type).toBe('imap-smtp');
});
