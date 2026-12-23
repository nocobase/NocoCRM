// @vitest-environment node

import { createTestDatabase } from '@nocobase/app-testing/server';
import { expect, it } from 'vitest';
import migration from '../../database/main/migrations/202612230001_crm_task_order.js';

it('creates and removes the mixed-direction task index', async () => {
  const test = await createTestDatabase();
  const isolated = test.database;
  try {
    const builder = isolated.builder();
    const connection = isolated.connection();
    const context = {
      builder,
      query: isolated.query(),
      connection,
    } as never;
    await builder.createCollection('crmTasks', (c) => {
      c.string('id', { length: 36, nullable: false });
      c.primary('id');
      c.datetimeTz('createdAt', { nullable: false });
    });
    const index = async () =>
      (
        await connection.schemaInspector.getPhysicalCollection({
          tableName: 'crm_tasks',
        })
      )?.indexes?.find((one) => one.name === 'crm_tasks_created_desc_id_asc');
    await migration.up(context);
    expect((await index())?.keys).toMatchObject([
      { columnName: 'created_at', order: 'desc' },
      { columnName: 'id', order: 'asc' },
    ]);
    await migration.down(context);
    expect(await index()).toBeUndefined();
  } finally {
    await test.destroy();
  }
});
