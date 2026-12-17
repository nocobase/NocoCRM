import { createAppViteConfig } from '@nocobase/dev-config/vite/app';
import { loadAppVitePlugins } from '@nocobase/dev-config/vite/plugins';
import path from 'path';
import { runnerImport } from 'vite';
import {
  createDevClientConfigPlugin,
  createDevProxy,
} from '@nocobase/app-cli/dev/proxy';

const numberFromEnv = (value: string | undefined): number | undefined => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

// https://vite.dev/config/
export default createAppViteConfig(async (environment) => {
  const command = environment.command;
  // Configuration is loaded by the application runtime. Vite should only
  // consume the environment explicitly supplied by the invoking process;
  // reading .env here would make the client and server use different paths.
  const env = process.env;
  // `pnpm dev` passes the mount path it resolved; the preset serves from it, and a build does not depend on one.
  const appBase = env.APP_BASE_PATH ?? '';
  const devClientConfig =
    command === 'serve'
      ? createDevClientConfigPlugin(appBase, env.PROXY_TARGET_URL)
      : undefined;
  const viteHmrHost = env.APP_VITE_HMR_HOST;
  const viteDevPort = numberFromEnv(env.APP_VITE_DEV_PORT) ?? 5173;

  const loadDictionary = () =>
    runnerImport<typeof import('./client/locales/crm/index.js')>(
      path.resolve(__dirname, 'client/locales/crm/index.ts'),
      { configFile: false, envFile: false },
    );
  let dictionary: ReturnType<typeof loadDictionary> | undefined;

  return {
    root: __dirname,
    ...(command === 'build' ? { base: env.CDN_BASE_URL?.trim() || './' } : {}),
    plugins: [
      // The editable CRM dictionary pairs English and Chinese. Evaluate it
      // at build time so each lazy locale loads only its own strings.
      {
        name: 'crm-locale-split',
        apply: 'build',
        enforce: 'pre',
        // The shell asks all registered plugins for the same locale together.
        // Group by language without merging unrelated routes into the entry.
        outputOptions(options) {
          if (options.inlineDynamicImports || options.manualChunks) return;
          return {
            ...options,
            onlyExplicitManualChunks: true,
            manualChunks(id) {
              const locale =
                /\/node_modules\/@nocobase\/app-plugin-[^/]+\/(?:client\/|shared\/)?locales\/(?:[^/]+\.)?([a-z]{2}-[A-Z]{2})\.ts$/.exec(
                  id,
                );
              // Authentication imports its English errors synchronously.
              if (locale && !id.includes('/app-plugin-authentication/'))
                return `plugins-${locale[1]}`;
            },
          };
        },
        resolveId(source, importer) {
          if (source !== './crm/index.js' || !importer) return;
          if (importer.endsWith('/client/locales/en-US.ts'))
            return '\0crm:en-US';
          if (importer.endsWith('/client/locales/zh-CN.ts'))
            return '\0crm:zh-CN';
        },
        async load(id) {
          if (id !== '\0crm:en-US' && id !== '\0crm:zh-CN') return;
          dictionary ??= loadDictionary();
          const { module } = await dictionary;
          const key = id === '\0crm:en-US' ? 'crmEn' : 'crmZh';
          return `export const ${key} = ${JSON.stringify(module[key])};`;
        },
      },
      ...(await loadAppVitePlugins({ appRoot: __dirname, environment })),
      ...(devClientConfig ? [devClientConfig] : []),
    ],
    server: {
      proxy:
        command === 'serve'
          ? createDevProxy(appBase, env.PROXY_TARGET_URL)
          : undefined,
      watch: {
        ignored: [
          '**/storage/**',
          // Vite only excludes dist/client automatically. The server build and
          // vendored packages also live in dist and can exhaust file watchers.
          // Scope this to the app so linked dependencies still receive HMR.
          (filePath: string) => {
            const relativePath = path.relative(__dirname, filePath);
            return (
              relativePath === 'dist' ||
              relativePath.startsWith(`dist${path.sep}`)
            );
          },
        ],
      },
      ...(command === 'serve'
        ? {
            hmr: {
              ...(viteHmrHost ? { host: viteHmrHost } : {}),
              clientPort: viteDevPort,
            },
          }
        : {}),
    },
    resolve: {
      dedupe: ['react', 'react-dom', 'react-router'],
    },
  };
});
