# Quality test data

Read this before changing the quality dataset or adding a business table, record kind, role, permission boundary or major page.

## Startup

Use a fresh local instance with its own `APP_STORAGE_DIR`, an empty business database, `APP_PUBLIC_ORIGIN=http://127.0.0.1:<port>`, `APP_TEST_DATA=quality` and a private 12–128 character `QUALITY_SEED_PASSWORD` supplied by the test environment. The normal configuration has neither test setting. A production build can run in this isolated setup. Keep sample data, Demo Mode, external model services, mail credentials and shared workers off.

Disable outbound email services on the quality instance, including SMTP channels and the system mailer. Actions performed during tests, such as approval decisions, can trigger notifications even though generation itself sends nothing.

Keep the WhatsApp number in demo mode. With a test-only application encryption key, even an administrator gets 404 for update, delete and check. Without that key, update fails earlier with 503. Do not connect a real number to test these operations.

The main database must be SQLite (for example `DB_FILENAME=/path/to/quality.sqlite`) or loopback PostgreSQL/MySQL (`DB_DATABASE=quality`). Test names are `quality`, a suffixed `quality_…` or `quality-…`, `test_…` or the database test harness's `nbt_…`. SQLite files end in `.sqlite` or `.db`. Only loopback PostgreSQL may use an ordinary database name such as `postgres` when the connection selects a single dedicated schema with a test name, as `createTestDatabase` does. A missing schema, `public` or a search path with multiple schemas does not qualify. The default disk must be local filesystem storage. The optional performance dataset is still unsupported.

`server/config/app.ts` declares the settings. The last provider in `server/providers/index.ts`, `server/test-data/provider.ts`, awaits generation in `ready()` and writes `quality/manifest.json` in application storage. A missing switch skips all fixture work. A failed isolation check stops startup before fixture writes.

## Data and permissions

- `server/test-data/quality/seed.ts` checks for unrelated data before creating users, assigning explicit roles with the CRM's Users role scope, and inserting records in one transaction. The native authentication service hashes credentials. The approval lifecycle creates and transitions requests on a fixed clock, so approver rules and decisions work normally. The generator does not enqueue messages or call a model.
- `fixtures.ts` derives stable IDs from seed 7301 and semantic names. Keep existing keys and markers. The `quality-dataset-v1` settings row retains the original IDs on older isolated databases. A repeat start on an intact dataset reuses it. Start with a fresh database after destructive tests.
- The six identities in `identities.ts` are root, two managers, two representatives and a Member-only user. Four owners each have a main and a spare record of every kind. Additional records exercise a pooled and a converted lead, all nine opportunity stages, shared and completed tasks, three independent pending decisions and two closed approvals. Totals are 10 leads, 8 companies, 8 contacts, 17 opportunities, 10 tasks and 13 approvals.
- At generation time `seed.ts` reads `apiDocsToken.getDocument()` once. For the administrator and each other identity it checks every distinct `x-cli.action`. The CRM actor's authorization context checks `type:id/action` with `can`, and the Agents caller gate supplies the other actions. Roster access (`agents.agents/view`) requires app membership, including Member. Keep record-scoped grants suffixed with `.related`. The root-only administration labels in `declarations.ts` cover operations without a documented action.
- Each protected ID needs one base entry without `on` for marker checks and read-back. Use `on` for exceptions, such as an administrator reading a mailbox through Team mail. Match the API document's path templates, including parameter names.
- `related.ts` supplies the marked comment, company signal, model results, in-app message, terminal accepted and failed deliveries, private assistant conversations, revoked mailbox and simulated WhatsApp conversation. `bindings.ts` projects relationships and selects IDs per API path. `declarations.ts` describes operations without a business action in the API document. Keep credentials out of the manifest, which references the password by environment variable name only.

Maintain these records and their permission lists alongside the features they cover. Run `pnpm exec vitest run tests/logic/quality-test-data.test.ts` to compare persisted relationships, API declarations, protected markers and authorization outcomes. Check two fresh starts for identical data and manifest output and generation under a minute. See the quality-flow Skill's `test-data.md` for the integration contract.

To run the full permission scanner in the same suite, set `QUALITY_PERMISSION_ENGINE` to the absolute path of the trusted `quality-dimension-permissions/scan/engine.mjs` from Studio. It runs against a separate disposable test application. The test checks sign-in, session and inventory compatibility. Review the scanner's authorization findings separately. Without the external module, the suite still checks the manifest against the live API document and exercises record access.
