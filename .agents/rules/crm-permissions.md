# Roles and permissions

Read this before changing the CRM's roles, permission sets, composite resources, page grants, capabilities, or user deletion.

The Users plugin's own permission-set role scope is switched off in `server/config/users.ts` in favour of the CRM's role scope (`server/providers/crm/user-roles.ts`, registered by `CrmProvider`; its `options()` reads through the connection it is given, since the Users plugin calls it inside a transaction, where a second connection waits for the first): Member and the three CRM roles per user (their grants add up), explicitly empty roles allowed, and the last administrator protected. The CRM's administrator is the plugin's own root set (`root`: unrestricted, assignable to users, its last holder kept), so `server/config/authorization.ts` overrides nothing and `roleKey('system-administrator')` is `root`; the two sales roles are the CRM's own sets. An installation whose administrator was the CRM's former `crm-system-administrator` set (once configured as the root set) has its holders moved to `root` and that set deleted once at boot (marker `authz-root-v1`). The plugin's seeded `member` set carries no business grants. It is a visible, removable direct creation default; a roleless person keeps authenticated account basics only. The permission model is declared as the plugin's resources in `server/providers/crm/resources.ts`, which the role editor lists by itself (`permissionWorkspaceSelection` is deprecated and empty; add nothing there).

**Pages and actions are separate grants** since template 3.0.0-beta.11. Opening a page is `{ type: 'page', id, action: 'access' }`, checked by the client from the route's `authz` in `client/routes.ts` (a route without one is root-only); doing something is `{ type: 'resource', id, action }`, checked by the API. Holding one never implies the other, so a role needs both, and an API must check the action, never the page. `usedOn` on a resource only tells the editor which pages it belongs to. The resources are:

- one per object (`crm.leads` … view / create / edit / delete, each with a `records` scope chosen from `allRecords`, `recordsIOwn` and `recordsICreated`; the choices are per object, so View and Edit also offer the records one created);
- `crm.sales`: assign, approve, export and sendWhatsApp, the capabilities `capability()` asks for. Whether a user may act on a record they do not own is the edit scope, reported as `permissions.<entity>.update.all`;
- `crm.whatsapp` view: the conversations not linked to a record yet;
- `crm.settings` manage: every settings page of the CRM, whose pages are `settings.crm` and `crm-whatsapp-connection`.

The plugins declare their own (`users`, `mail.workspace`, `mail.admin`, `scheduler.schedules`, `apiKeys`, `notification`, `config.appearance` …); `pnpm nocobase authorization check` reports a page or API naming one that does not exist; it reads the source without running it, so 28 findings are expected here (the CRM's titles in split locale files, its record routes and resources built in loops, and three in the Departments plugin itself): look for one beyond those. `client/pages/settings/page-permission-titles.ts` titles the pages with no menu entry of their own.

The two sales role sets are built from these (`crmPermissionSet`) and written once at installation by the seed `database/main/seeds/202610040001_crm_sales_permission_sets.ts`; boot never creates, restores or rewrites a set, so what an administrator edited or deleted stays. `202612210001_crm_authorization_resources` moved stored grants from the former `composite`, `crm` and `settings` types to these, in permission sets, API keys, data rules and agents, and keeps a journal its `down` restores from. Sets from before the resources existed are translated at boot first (`authz-resources-v1`). Titles are `{ key: 'crm.…', ns: 'crm' }` (the namespace is the package name, keys under `crm.authz`). The settings entry grants nothing and opens the first page its reader may open; the settings menu hides an entry its reader may not open, which is presentation only. A decision's record scope (the database package's filter AST) is compiled into the query builder by `compileFilter` in `server/providers/crm/authorization.ts`.

Quick reference for a person's own command-line and MCP access: `heldPluginActions()` in `server/providers/crm-agents/gate.ts` offers a person the plugins' actions they are granted, while an agent's run keeps only what the CRM gives it. Command-line access itself is off by default since template 3.0.0-beta.15: an administrator turns it on in System settings › AI › CLI (`agents.cli.enabled`), and a role then needs `agents.cli` use; until then a command-line sign-in gets 403 `CLI_DISABLED`. Agents' runs, MCP, the browser and API keys are not affected (`tests/logic/cli-access.test.ts`).

The CRM's role scope (`user-roles.ts`) gives the users plugin the deletion hooks it requires before deleting anyone: `assertCanDelete` refuses the last administrator and anyone a CRM record still names as owner, creator or approver (`holdsCrmRecords`), and `onDelete` drops the account's CRM roles.

Authentication beta.15, Authorization beta.32 and Users beta.10 must be upgraded
together with old account writers stopped. After a coordinated database/config
backup, apply `202611010001_authorization_explicit_member_assignments`: it preserves
legacy Member access as explicit user assignments before removing the global
assignment. Rollback restores the matching old runtime and database backup.

The CRM keeps its custom `app` role scope to protect the last administrator and
accounts referenced by business records. Its managed roles include Member; it
reports actual independent global assignments instead of claiming inherited Member
access. The user form applies `defaultValue` only to creation, retains an explicit
empty array, and never restores roles on a profile edit. The user list displays
saved assignments. `authorization-assignment-safety.test.ts` rejects all wildcard
initialization grants and verifies roleless sign-in and denied business APIs.

`registerCrmResources` protects the sales role keys with the Authorization
plugin's `assignableTo: ['user']`. Administrators can still edit titles and
grants, delete or recreate a role, and add or remove individual members.
The plugin locks the keys against renaming. It checks subject types on both
assignment and replacement, but treats a user ID as a literal. Keep the
`authorizationAssignPermissionSet` route override on upgrade until the plugin
also rejects `user:*` for these roles. The Users endpoints already require
an account. Leave existing assignments intact.
