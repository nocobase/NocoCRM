import type { AppConfigFactory } from '@nocobase/app-server/config';
import { defineApiConfig, type ApiConfig } from '@nocobase/app-server/router';

// Runs before route limits. Allow a 20 MiB file plus multipart overhead.
const api: AppConfigFactory<ApiConfig> = defineApiConfig({
  defaults: { bodyLimit: '21mb' },
});

export default api;
