import { defineMailChannelsConfig } from '@nocobase/app-plugin-notification-providers/config';
import { type AppConfigFactory } from '@nocobase/app-server/config';
import type { NotificationConfig } from '@nocobase/app-plugin-notification/server';

const notification: AppConfigFactory<NotificationConfig> =
  defineMailChannelsConfig({
    fields: {
      'channels.*.enabled': { type: 'boolean', default: true },
      'channels.*.mailer': { references: 'mailers' },
      'channels.*.host': { required: true },
      'channels.*.port': { type: 'number', required: true },
      'channels.*.secure': { type: 'boolean' },
      'channels.*.replyTo': { advanced: true },
      'channels.*.apiKey': { required: true },
      'channels.*.webhookUrl': { required: true },
      'channels.*.service': { required: true, enum: ['aliyun', 'tencent'] },
      'channels.*.signName': { required: true },
      'channels.*.templates.*.templateId': { required: true },
      'channels.*.aliyun.endpoint': { advanced: true },
      'channels.*.aliyun.regionId': { advanced: true },
      'channels.*.tencent.endpoint': { advanced: true },
      'channels.*.tencent.region': { advanced: true },
    },
    // The inbox is where every notice of the CRM goes, and the in-app plugin adds only the channel type, so the channel
    // is declared here: a config.yml that leaves it out would lose them all.
    // Browser push reaches only people who turned it on for a browser; it sends nothing until VAPID keys are set.
    defaults: {
      channels: {
        inbox: { type: 'in-app', provider: 'in-app' },
        webPush: { type: 'web-push', provider: 'web-push' },
      },
    },
  });

export default notification;
