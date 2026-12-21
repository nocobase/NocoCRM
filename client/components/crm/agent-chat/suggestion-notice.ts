import type { NewsNotice } from '@nocobase/app-plugin-agents/client/chat';
import { toText } from '../api.js';

export type Suggestion = {
  entity: 'leads' | 'opportunities' | 'approvals' | 'tasks';
  recordId: string;
  entryId: string;
};

// The suggestion an AI agent's notice names (server/providers/crm-agents/
// ai-work-news.ts), when it is a card to show: a lead's, a deal's, an
// approval's or a task's, ready or shown; a failure or a company's signals
// are their line alone.
export function suggestionOf(notice: NewsNotice): Suggestion | null {
  if (notice.type !== 'aiWork') return null;
  const params = notice.params ?? {};
  const entity = toText(params.entity);
  const recordId = toText(params.recordId);
  const entryId = toText(params.entryId);
  if (
    !['leads', 'opportunities', 'approvals', 'tasks'].includes(entity) ||
    !recordId ||
    !entryId ||
    params.outcome === 'failed'
  )
    return null;
  return { entity: entity as Suggestion['entity'], recordId, entryId };
}

// Which message shows a suggestion's card: the first mounted notice naming
// it; the others are their line alone.
export class ShownSuggestions {
  private readonly claims = new Map<string, string[]>();
  private readonly listeners = new Set<() => void>();

  public readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  public first(key: string): string | undefined {
    return this.claims.get(key)?.[0];
  }

  public claim(key: string, messageId: string): () => void {
    this.claims.set(key, [...(this.claims.get(key) ?? []), messageId]);
    this.tell();
    return () => {
      const left = (this.claims.get(key) ?? []).filter(
        (id) => id !== messageId,
      );
      if (left.length) this.claims.set(key, left);
      else this.claims.delete(key);
      this.tell();
    };
  }

  private tell(): void {
    for (const listener of this.listeners) listener();
  }
}
