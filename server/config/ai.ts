import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

// A model service as config.yml declares it under `ai.llmServices`, keyed by
// its name.
export interface CrmModelService {
  title?: string;
  provider?: string;
  enabled?: boolean;
  sort?: number;
  options?: Record<string, unknown>;
  enabledModels?: { value: string; label?: string }[];
}

export interface CrmAiConfig {
  llmServices: Record<string, CrmModelService>;
}

/**
 * The model services a deployment configures for the CRM's AI, which
 * server/providers/crm-agents/model-services.ts creates on the Agents
 * plugin's Models page at start when they are not there yet. Application
 * section: the AI Employee plugin that once owned `ai` is gone, and the
 * Agents plugin reads its services only from that page.
 */
const ai: AppConfigFactory<CrmAiConfig> = defineAppConfig({
  // DeepSeek alone by default (since 2026-10-21), without a key: a
  // deployment adds its model services on the Models page (Settings › AI ›
  // Model services), which manages them afterwards. config.yml may still
  // give this one its key (`ai.llmServices.deepseek.options.apiKey`) or add
  // services (Qwen through DashScope, OpenAI…) to be created at start; one
  // left without a key is not created. There is no environment variable for
  // the key any more (DEEPSEEK_API_KEY until 2026-12-03): a variable that
  // only seeded the page once read as the setting itself on a hosting
  // platform's variables page.
  defaults: {
    llmServices: {
      deepseek: {
        title: 'DeepSeek',
        provider: 'deepseek',
        enabledModels: [
          { label: 'DeepSeek-V4.1-Flash', value: 'deepseek-flash' },
        ],
        enabled: true,
        sort: 20,
      },
    },
  },
});

export default ai;
