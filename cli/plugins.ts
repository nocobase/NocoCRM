import {
  defineCliPlugin,
  defineCliPlugins,
  type AppCliPlugins,
} from '@nocobase/app-cli';
import scheduler from '@nocobase/app-plugin-scheduler/cli';
import approvals from '@nocobase/app-plugin-approvals/cli';
import agents from '@nocobase/app-plugin-agents/cli';
import { approvalCheckExtension } from '../server/approvals-extension.js';
import demoMode from '@nocobase/app-plugin-demo-mode/cli';

// Array order is command registration order. A plugin contributes its commands
// by appearing in this list; removing its entry and its import removes them.
// Application change: the application's own build step, declared as a plugin
// entry since build hooks are contributed only by plugins. It copies the CRM's
// method skills into dist (scripts/utils/copy-skills.mjs), which the AI
// Employee plugin's hook did until the plugin was removed.
const crmBuild = defineCliPlugin({
  packageName: '@nococrm/crm-cli',
  buildHooks: {
    afterServerBuild: [
      {
        command: ['node', 'scripts/utils/copy-skills.mjs'],
        label: "Copy the CRM's skills",
      },
    ],
  },
});

// The approver type the flow under approvals/ uses, which the Approvals
// plugin's offline checks read from a registered entry; defineCliPlugin()
// takes no such field.
const crmCli = Object.assign({}, crmBuild, { approvalCheckExtension });

const cliPlugins: AppCliPlugins = defineCliPlugins([
  // Left out of the template's list, which the Plugins page then reports.
  scheduler,
  approvals,
  agents,
  crmCli,
  demoMode,
]);

export default cliPlugins;
