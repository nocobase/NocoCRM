import type { AppConfigFactory } from '@nocobase/app-server/config';
import { defineApiConfig, type ApiConfig } from '@nocobase/app-server/router';

// Match the Mail route's allowance for a 25 MiB file plus multipart overhead.
const api: AppConfigFactory<ApiConfig> = defineApiConfig({
  defaults: { bodyLimit: '27mb' },
});

export default api;
