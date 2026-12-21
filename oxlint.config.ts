import { createApplicationConfig } from '@nocobase/dev-config/oxlint';

export default createApplicationConfig({
  ignores: [
    '.extension-state/**',
    'client-old/**',
    'public/r/**',
    'storage/**',
    // The approval hooks' types are the Approvals plugin's own, checked by
    // `nocobase approvals check` and the build.
    'approvals/*/hooks/**',
    // Internal workspace packages own their lint and TypeScript configurations.
    'packages/**',
    // The NocoSolution clone: another repository's documents and scripts.
    'nocosolution/**',
  ],
});
