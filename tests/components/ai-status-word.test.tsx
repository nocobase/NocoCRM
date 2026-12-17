import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { crmEn } from '../../client/locales/crm/index.js';

// The word saying where an AI suggestion stands, beside the chip's name on a
// record's page. It reads in the full primary on the chip's tint, which keeps
// it above 3:1 in light and dark; a lighter primary fell below it.

vi.mock('../../client/components/crm/api.js', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../../client/components/crm/api.js')
  >()),
  useCrmText: () => ({
    text: (key: string): string => {
      const value = key
        .split('.')
        .reduce<unknown>(
          (node, part) => (node as Record<string, unknown>)?.[part],
          crmEn,
        );
      return typeof value === 'string' ? value : key;
    },
    language: 'en-US',
  }),
}));

const { AiStatusWord } =
  await import('../../client/components/crm/ai-status-word.js');

describe('an AI chip status word', () => {
  it.each(['accepted', 'ignored', 'waiting'])(
    'shows %s in the full primary, never a faded one',
    (status) => {
      const { container } = render(<AiStatusWord status={status} />);
      const word = container.querySelector('span');
      expect(word?.classList.contains('text-primary')).toBe(true);
      expect(word?.className).not.toMatch(/text-primary\/\d+/);
    },
  );

  it('shows a failure in the destructive colour', () => {
    render(<AiStatusWord status='failed' />);
    const word = screen.getByText(crmEn.aiChip.status.failed);
    expect(word.classList.contains('text-destructive')).toBe(true);
  });
});
