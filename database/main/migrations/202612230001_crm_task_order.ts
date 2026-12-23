import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';
import type { Knex } from 'knex';

const index = 'crm_tasks_created_desc_id_asc';
const migration: MigrationDefinition = defineMigration({
  name: '202612230001_crm_task_order',
  async up({ connection }: MigrationContext): Promise<void> {
    // The schema adapter sends only column names to Knex. A backwards
    // scan of an ascending pair would also reverse the id tie-breaker.
    const client = await connection.client<Knex>();
    await client.raw('CREATE INDEX ?? ON ?? (?? DESC, ?? ASC)', [
      index,
      'crm_tasks',
      'created_at',
      'id',
    ]);
  },
  async down({ connection }: MigrationContext): Promise<void> {
    const client = await connection.client<Knex>();
    await client.schema.alterTable('crm_tasks', (table) =>
      table.dropIndex([], index),
    );
  },
});

export default migration;
