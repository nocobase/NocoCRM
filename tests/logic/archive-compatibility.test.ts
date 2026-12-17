// @vitest-environment node
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { create, WriteEntry } from 'tar';
import { expect, it, type TestContext } from 'vitest';

const run = promisify(execFile);

async function archive({ onTestFinished }: TestContext, entries: WriteEntry[]) {
  const dir = await mkdtemp(join(tmpdir(), 'crm-archive-'));
  onTestFinished(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'bundle.tar.gz');
  await create({ file, gzip: true }, entries);
  return file;
}

it('verifies the digest and contents of a compressed backup without a database', async (context) => {
  const manifest = {
    formatVersion: 1,
    app: { name: 'crm', version: '1.0.0' },
    createdAt: '2026-01-01T00:00:00Z',
    online: false,
    connections: [],
    disks: [],
    secrets: { fingerprints: [] },
    indexSha256: createHash('sha256').digest('hex'),
    limitations: [],
  };
  const file = await archive(context, [
    new WriteEntry({ path: 'index.jsonl' }, ''),
    new WriteEntry({ path: 'manifest.json' }, JSON.stringify(manifest)),
  ]);
  const hash = createHash('sha256')
    .update(await readFile(file))
    .digest('hex');
  const { stdout } = await run('pnpm', [
    'nocobase',
    'backup',
    'verify',
    file,
    '--archive-only',
    '--sha256',
    hash,
    '--json',
  ]);
  expect(JSON.parse(stdout)).toMatchObject({ ok: true });
});

it('skips unrelated entries and merges log streams in time order', async (context) => {
  const file = await archive(context, [
    new WriteEntry({ path: 'app.log' }, '{"time":2000,"msg":"later"}\n'),
    new WriteEntry({ path: 'manifest.json' }, '{}'),
    new WriteEntry({ path: 'worker.jsonl' }, '{"time":1000,"msg":"earlier"}\n'),
  ]);
  const out = file + '.jsonl';
  // The CLI installs process-wide command state, so run it in its own process.
  await run(process.execPath, [
    '--input-type=module',
    '-e',
    `import { runAppCli } from '@nocobase/app-cli-client';
     await runAppCli({
       bin: 'crm-test', displayName: 'CRM test', stateDir: '.crm-test',
       runCredentialsFile: '.crm-test/run.json',
     }, ['logs', 'timeline', process.argv[1], '--out', process.argv[2]]);`,
    file,
    out,
  ]);
  const lines = (await readFile(out, 'utf8')).trim().split('\n');
  expect(lines.map((line) => JSON.parse(line).msg)).toEqual([
    'earlier',
    'later',
  ]);
});
