# Changelog

## Unreleased

- A task due on a date alone shows and keeps the date picked, in the new task
  dialog and when edited, whatever the browser's time zone. A browser ahead of
  the business time zone showed the next day, and one 12 hours or more ahead
  also saved the day before.
- An opportunity counts as past its close date from the day after it, in the
  business time zone. It counted from midnight UTC of the day itself, 8:00 in
  Shanghai. The daily check takes close and resume dates as days too.
- A WhatsApp conversation offers Change link, Not a customer and Mark as spam
  only to people who may edit the lead or contact it is linked to; opening the
  link dialog by its address says why it can't be changed.
- On a phone, the header keeps a gap between the logo and its buttons, draws
  the inbox and More buttons without a border, and the account avatar smaller.
- Upgrade the application template to 3.0.0-beta.12. The mail pages moved from
  `/mail` to `/mailboxes`; the former addresses still open them. The ways to sign
  in are configuration (`auth.authenticators`), so an administrator turns one
  on or off without a restart; accounts are still created by an administrator,
  so give a social or single sign-on provider `signUp: existing`. API keys and
  agents can be given administrative actions such as assigning roles, which are
  never ticked by default. Back up the database first: two plugin migrations
  run at the first start. **On MySQL 8 without TLS, an account using
  `caching_sha2_password` may fail to connect**: turn on verified TLS before
  upgrading or, on a trusted network only, set the connection's
  `driverOptions.allowPublicKeyRetrieval: true`.
- The CRM no longer brings its own list of mailbox servers (Gmail, Yahoo,
  iCloud, Zoho, Fastmail, Tencent Exmail, Alibaba Mail and QQ Mail by
  IMAP/SMTP). An administrator adds the services people connect to on System
  settings › Mail. **Accounts already connected through one of them stop
  syncing until a service with the same name is added again**: `gmail-imap`,
  `yahoo-mail`, `icloud-mail`, `zoho-mail`, `fastmail`, `tencent-exmail`,
  `aliyun-qiye` or `qq-mail`.
- Deal approvals now run on NocoBase's Approvals plugin. Approvals in the menu
  opens its approval center, where the approver decides and the applicant
  follows the request; the request itself, with its deal, files, comments and
  AI review, opens from there and from the deal, at `/approval-records`. New
  requests and decisions are notified by the plugin. The flow is
  opened at the first start and takes over the requests already waiting; an
  administrator can close it on System settings › Approvals, and no approval
  can be submitted while it is closed.
- Upgrade the application template to 3.0.0-beta.11: access to a page and the
  actions on its records are granted separately (existing roles are converted),
  and System settings gains Departments and Appearance. The mail pages, the
  inbox and the assistant's panel are now the plugins' own: AI suggestions wait
  in the inbox's Pending tab, conversations live at `/chat` and are named by
  the model answering, and the assistant's models are managed on System
  settings › AI › Agents (the models offered before are converted once). The
  floating ask box is gone. Two of the plugins' migrations cannot be reversed:
  stop the application and back up the database before deploying.
- Upgrade Demo Mode from 0.2.0-beta.9 to 0.2.0-beta.13: on a demo site, the
  language a visitor chooses now stays in that visitor's own browser instead
  of being saved to the shared demo account, where it changed the language for
  everyone using that account. The route patch the CRM carried for 0.2.0-beta.9
  is removed, since the plugin now includes that fix.
- Upgrade Demo Mode to 0.2.0-beta.9 with the packages it requires, among them
  App Server 5.0.0-beta.1, Agents 2.0.0-beta.5, Users 2.0.0-beta.15 and
  Caching 1.0.0-beta.4: on a demo site, a visitor opening a link to any
  signed-in page is now signed in and lands on that page, not only one opening
  the home page. App Server 5 drops the deprecated `@nocobase/app-server/mailer`
  entry, which the CRM did not use; its mail settings are unchanged.
- Upgrade the application template to 1.0.0-beta.86 (NocoBase app-server 4):
  every list says when it is loading, finds nothing, is refused or fails to
  load, with Retry or Clear filters in its header, so a failed read no
  longer looks like an empty list; the password reset mail has its own
  sender (`auth.email`, the `AUTH_EMAIL_*` variables).
- Upgrade the application template to 1.0.0-beta.84: user and role settings
  send an operation key, so a repeated save writes once, and show submission
  errors beside their fields.
- Wait for demo mailboxes to disappear before reusing their addresses, handle
  in-flight removal and disabled providers, and report cleanup failures or
  pending account IDs on timeout.
- Process demo conversation/file cleanup and generated-record tracking in
  batches while preserving the complete dataset and user sessions.
- Upgrade Demo Mode to 0.2.0-beta.6 with the packages it requires, among them
  Agents 2.0.0-beta.0, Jobs 1.0.0-beta.5 and Queue 1.0.0-beta.10: a failed daily
  demo reset is retried and an interrupted one recovered. The sample-data banner
  and the demo overview's counts now come from the plugin's own state.
- Redis Jobs and Queue need the commercial `@nocobase/app-plugin-jobs-redis` and
  `@nocobase/app-plugin-queue-redis` plugins, and each Redis configuration must
  declare `adapter: redis`; the application no longer supplies Redis defaults. An
  active `agents.vectors` setting now stops the application from starting.
