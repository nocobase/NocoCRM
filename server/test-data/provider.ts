import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Application } from '@nocobase/app-server/application';
import { loggingToken } from '@nocobase/app-server/logging';
import { isDemoMode } from '@nocobase/app-plugin-demo-mode/server';
import { ServiceProvider } from '@nocobase/service-provider';

/**
 * The quality test dataset, built at startup when an isolated test instance
 * sets `APP_TEST_DATA=quality` (`app.testData`), as a NocoBase Studio quality
 * test does before testing permissions, performance and the interface. An
 * ordinary start leaves the setting unset and this does nothing. Before
 * writing anything it checks that the instance is isolated, failing startup
 * when it is not; the generator then refuses a database with business data
 * of its own (quality/seed.ts). The CRM has no performance dataset yet.
 */
export default class TestDataProvider extends ServiceProvider<Application> {
  name = 'crm-test-data';

  override async ready(): Promise<void> {
    const { config } = this.app;
    const kind = config.get<'quality' | 'perf'>('app.testData');
    if (kind === undefined) return;
    if (kind === 'perf')
      throw new Error('This application has no performance test data yet.');

    const origin = URL.parse(config.get<string>('app.publicOrigin') ?? '');
    if (
      origin?.protocol !== 'http:' ||
      origin.hostname !== '127.0.0.1' ||
      !origin.port ||
      origin.username ||
      origin.password
    )
      throw new Error(
        'Test data requires a 127.0.0.1 HTTP public origin with an explicit port.',
      );
    if (config.get<boolean>('app.sampleData'))
      throw new Error('Test data requires app.sampleData=false.');
    if (isDemoMode(this.app.container))
      throw new Error('Test data requires Demo Mode to be off.');
    if (config.get<string>('drive.disks.local.driver') !== 'fs')
      throw new Error('Test data requires drive.disks.local.driver=fs.');
    if (config.get<string>('drive.default') !== 'local')
      throw new Error('Test data requires the local disk as the default.');
    for (const key of ['jobs.default', 'queue.default', 'scheduler.jobs']) {
      const backend = config.get<string>(key);
      if (backend && backend !== 'memory')
        throw new Error('Test data requires local memory workers.');
    }
    const password = config.get<string>('app.testDataPassword');
    if (!password || password.length < 12 || password.length > 128)
      throw new Error(
        'Set QUALITY_SEED_PASSWORD to a private 12–128 character test password.',
      );

    // The quality runner boots a production build. Check the actual database
    // target, including SQLite's database alias, independently of NODE_ENV.
    const db = config.get<{
      dialect: string;
      database?: string;
      schema?: string;
      filename?: string;
      host?: string;
    }>('database.connections.main');
    const testName =
      /^(?:quality(?:[_-][a-z0-9_-]+)?|nbt_[a-z0-9_]+|test_[a-z0-9_]+)$/i;
    const sqliteFile = path.parse(db?.database || db?.filename || '');
    const localTest =
      config.get<string>('database.default') === 'main' &&
      db &&
      (db.dialect === 'sqlite'
        ? ['.sqlite', '.db'].includes(sqliteFile.ext) &&
          testName.test(sqliteFile.name)
        : ['postgres', 'mysql'].includes(db.dialect) &&
          ['127.0.0.1', '::1', 'localhost'].includes(db.host ?? '') &&
          (testName.test(db.database ?? '') ||
            // The PostgreSQL test harness shares a database but assigns
            // each app a single dedicated schema, with no public fallback.
            (db.dialect === 'postgres' &&
              typeof db.schema === 'string' &&
              testName.test(db.schema))));
    if (!localTest)
      throw new Error(
        'Test data requires a dedicated local test database (quality or quality.sqlite).',
      );

    const { seedQualityData } = await import('./quality/seed.js');
    const { manifest, ...summary } = await seedQualityData(this.app, password);
    const file = this.app.paths.storage('quality/manifest.json');
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, `${JSON.stringify(manifest, null, 2)}\n`, {
      mode: 0o600,
    });
    this.app.container
      .resolve(loggingToken)
      .getLogger('app')
      .info({ ...summary, manifestFile: file }, 'Loaded quality test data');
  }
}
