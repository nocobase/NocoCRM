import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Dataset startup checks require a named file. Use WAL from the first
// migration so many small commits don't each sync a rollback journal.
// Always create a private directory, never change an existing database.
export function createDatasetSqlite(parent: string): string {
  const directory = mkdtempSync(join(parent, 'crm-dataset-'));
  const filename = join(directory, 'test_dataset.sqlite');
  const db = new DatabaseSync(filename);
  try {
    db.exec('PRAGMA journal_mode = WAL');
  } finally {
    db.close();
  }
  return filename;
}

// Local Playwright deployments own this directory until their server stops.
if (import.meta.main) console.log(createDatasetSqlite(tmpdir()));
