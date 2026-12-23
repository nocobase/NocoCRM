// @vitest-environment node

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { AppConfig, defaultAppConfigs } from '@nocobase/app-server/config';
import { expect, it } from 'vitest';
import notification from '../../server/config/notification.js';

// The CRM's notices all go to the inbox, whether or not config.yml names it.
it.each([
  ['names no channel', '{}\n', undefined],
  [
    'names another channel',
    'notification:\n  channels:\n    other:\n      type: in-app\n',
    undefined,
  ],
  [
    'turns the inbox off',
    'notification:\n  channels:\n    inbox:\n      type: in-app\n      enabled: false\n',
    false,
  ],
])('has the inbox channel when config.yml %s', async (_, yaml, enabled) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'crm-notification-'));
  try {
    const file = path.join(directory, 'config.yml');
    await writeFile(file, yaml);
    const defaults = defaultAppConfigs({ notification });
    const config = new AppConfig().loadFile(file);
    await config.loadAll();
    config.mergeDefaults(defaults({} as never));
    config.defineSections(defaults.sections!);
    expect(await config.validate()).toEqual([]);
    const channels = config.get<{
      channels: Record<string, { type?: string; enabled?: boolean }>;
    }>('notification')?.channels;
    expect(channels?.inbox).toMatchObject({ type: 'in-app' });
    if (enabled === false) expect(channels?.inbox?.enabled).toBe(false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
