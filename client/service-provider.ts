import { ClientApplication, toasterToken } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import {
  inboxRenderersToken,
  inboxSourcesToken,
} from '@nocobase/app-plugin-notification-in-app/client';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  crmInboxSource,
  crmNoticeRenderer,
} from './components/crm/inbox-notices.js';
import { createToaster } from './lib/toaster.js';

// Navigation is declared on the routes (client/routes.ts); this provider sets
// the document title and registers the toaster.
export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = 'crm/client';
  private readonly undo: (() => void)[] = [];
  private previousDocumentTitle: string | undefined;

  public override register(): void {
    // What plugins and pages report through useToaster() reaches the Toaster in client/react-providers.ts from here.
    this.app.container.instance(toasterToken, createToaster());
  }

  public override boot(): Promise<void> {
    const configuredTitle = this.app.config.get<unknown>('app.title');
    const title =
      typeof configuredTitle === 'string' && configuredTitle.trim()
        ? configuredTitle.trim()
        : 'NocoCRM';
    this.previousDocumentTitle = document.title;
    document.title = title;
    const { container } = this.app;
    if (container.has(inboxRenderersToken))
      this.undo.push(
        container.resolve(inboxRenderersToken).register(crmNoticeRenderer),
      );
    if (container.has(inboxSourcesToken))
      this.undo.push(
        container.resolve(inboxSourcesToken).register(crmInboxSource),
      );
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    for (const undo of this.undo.splice(0)) undo();
    if (this.previousDocumentTitle !== undefined) {
      document.title = this.previousDocumentTitle;
    }
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
];

export default serviceProviders;
