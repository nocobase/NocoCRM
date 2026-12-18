import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags } from '@oclif/core';
import type { Interfaces } from '@oclif/core';

// What the administrator checked, as demoReview gives it
// (server/providers/crm/demo.ts).
export interface SampleDataConfirmResult {
  readonly step: 'whatsapp' | 'chats';
  readonly whatsappNumbers: readonly { id: string; phone: string }[];
  readonly conversations: readonly { id: string; title: string }[];
}

/**
 * Lets the sample data import go on after one stopped while creating the
 * WhatsApp or assistant conversations its manifest records only after
 * (Manifest.creating), which no start takes over by itself: the
 * administrator checks what --dry-run lists, deletes the demo
 * conversations left over, and confirms; the next start takes the import
 * back and imports again.
 */
export default class SampleDataConfirm extends AppCommand {
  static override summary =
    'Let the sample data import go on after one stopped while creating conversations.';
  static override examples = [
    '<%= config.bin %> <%= command.id %> --dry-run --json',
    '<%= config.bin %> <%= command.id %> --force',
  ];
  static override flags: {
    'dry-run': Interfaces.BooleanFlag<boolean>;
    force: Interfaces.BooleanFlag<boolean>;
  } = {
    'dry-run': Flags.boolean({
      default: false,
      description: 'List what to check without confirming anything.',
    }),
    force: Flags.boolean({
      default: false,
      description:
        'Confirm the leftover conversations have been checked, so the next start imports again.',
    }),
  };

  public async run(): Promise<SampleDataConfirmResult> {
    const { flags } = await this.parse(SampleDataConfirm);
    const outcome = await this.withApp(async ({ app }) => {
      app.registerProviders();
      await app.start();
      const { crmToken } =
        await import('../../../server/providers/crm/index.js');
      const { demoReview, confirmDemoReview } =
        await import('../../../server/providers/crm/demo.js');
      const crm = app.container.resolve(crmToken);
      const review = await demoReview(crm);
      if (!review || review.running || flags['dry-run'] || !flags.force)
        return { review, confirmed: false };
      const confirmed = await confirmDemoReview(crm);
      return { review: confirmed ?? review, confirmed: Boolean(confirmed) };
    });
    const { review, confirmed } = outcome;
    if (!review) {
      this.setStatus('success-noop');
      this.log('No sample data import is waiting for a check.');
      return { step: 'chats', whatsappNumbers: [], conversations: [] };
    }
    const result: SampleDataConfirmResult = {
      step: review.step,
      whatsappNumbers: review.whatsappNumbers,
      conversations: review.conversations,
    };
    if (review.running)
      throw new CommandError(
        'A sample data import is still moving on; try again once it has stood still for ten minutes.',
        { code: 'IMPORT_RUNNING', details: { ...result } },
      );
    const listing = [
      `The import stopped while creating ${review.step === 'chats' ? 'assistant conversations' : 'WhatsApp conversations'}.`,
      review.conversations.length
        ? `Assistant conversations it did not record (delete the demo's left over in Conversations): ${review.conversations.map((chat) => `${chat.title} (${chat.id})`).join('; ')}.`
        : 'No assistant conversation it did not record.',
      review.whatsappNumbers.length
        ? `Demo WhatsApp numbers it did not record, removed with the import: ${review.whatsappNumbers.map((number) => number.phone).join(', ')}.`
        : 'No demo WhatsApp number it did not record.',
    ];
    if (flags['dry-run']) {
      this.setStatus('success-noop');
      for (const line of listing) this.log(line);
      return result;
    }
    if (!confirmed) {
      if (!flags.force)
        throw new CommandError(
          'Check what the import left, then confirm with --force.',
          {
            code: 'FORCE_REQUIRED',
            exit: 2,
            details: { ...result },
            suggestions: [
              {
                message: 'List what to check',
                run: this.cliCommand([
                  'app',
                  'sample-data',
                  'confirm',
                  '--dry-run',
                ]),
              },
              {
                message: 'Confirm after checking',
                run: this.cliCommand([
                  'app',
                  'sample-data',
                  'confirm',
                  '--force',
                ]),
              },
            ],
          },
        );
      throw new CommandError(
        'The import changed while confirming; run the command again.',
        { code: 'IMPORT_CHANGED' },
      );
    }
    for (const line of listing) this.log(line);
    this.log(
      'Confirmed: the next start with sample data enabled takes the import back and imports it again.',
    );
    return result;
  }
}
