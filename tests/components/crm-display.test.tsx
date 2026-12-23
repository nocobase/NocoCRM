import { screen, fireEvent } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AttachmentList } from '../../client/components/attachment-list.js';
import { SafeImage } from '../../client/components/safe-image.js';
import {
  colon,
  listSeparator,
  quote,
} from '../../client/components/crm/punctuation.js';
import { InlineDate } from '../../client/components/crm/inline-date.js';
import { localDay } from '../../client/components/crm/local-day.js';
import { Status, Value } from '../../client/components/crm/common.js';
import { SignalTypeTag } from '../../client/components/crm/signal-type-tag.js';
import {
  DealTerms,
  DealUpdates,
} from '../../client/components/crm/evaluation/deal.js';
import { HistoryChanges } from '../../client/components/crm/timeline/changes.js';
import { StatusBadge } from '../../client/components/status-badge.js';
import { fieldEditor } from '../../client/components/crm/field-editor.js';
import { MultiChoice } from '../../client/components/crm/multi-choice.js';
import { crmMetadata, crmText, renderCrm } from '../helpers/crm-client.js';

const { text } = await crmText();
// The CRM's business time zone, west of UTC unless a test says otherwise.
const render = (ui: ReactElement, timeZone = 'America/New_York') =>
  renderCrm(ui, {
    // A status the CRM has no word for renders through its defaultValue.
    strictTranslations: false,
    metadata: {
      settings: { ...crmMetadata().settings, timeZone },
    },
  });

describe('CRM display controls', () => {
  it('keeps active record and signal badges blue and informational markers on the primary color', async () => {
    await render(
      <>
        <Status value='new' />
        <Status value='working' />
        <Status value='qualified' />
        <Status value='planned' />
        <Status value='negotiation' />
        <SignalTypeTag type='hiring' />
        <DealTerms
          terms={[{ topic: 'discount', term: '10%', status: 'pending' }]}
        />
        <StatusBadge tone='info'>Your decision</StatusBadge>
      </>,
    );
    for (const label of [
      'options.new',
      'options.working',
      'options.qualified',
      'options.planned',
      'options.negotiation',
      'signals.types.hiring',
      'evaluation.deal.termStatus.pending',
    ]) {
      // A task's planned status has no word of the CRM's, and reads as
      // itself (Status's defaultValue).
      const shown = label === 'options.planned' ? 'planned' : text(label);
      expect(await screen.findByText(shown)).toHaveClass(
        'text-info',
        'bg-info/10',
        'dark:bg-info/20',
      );
    }
    expect(screen.getByText('Your decision')).toHaveClass(
      'text-primary',
      'bg-primary/8',
      'dark:bg-primary/15',
    );
  });

  it.each([true, false])(
    'separates selected names in English with search enabled = %s',
    async (searchable) => {
      await render(
        <MultiChoice
          searchable={searchable}
          label='Approvers'
          choices={[
            { value: 'a', label: 'Alex' },
            { value: 'b', label: 'Sam' },
          ]}
          value={['a', 'b']}
          onChange={vi.fn()}
        />,
      );
      expect(await screen.findByText('Alex, Sam')).toBeDefined();
    },
  );
  it.each(['America/New_York', 'Asia/Shanghai'])(
    'shows a saved close or resume date as the picked day in %s',
    async (timeZone) => {
      const record = {
        id: 'a',
        name: 'Deal',
        ownerId: 'rep',
        createdById: 'rep',
        createdAt: '',
        updatedAt: '',
        expectedCloseAt: '2026-12-22T00:00:00.000Z',
        resumeAt: '2027-01-05',
      };
      await render(
        <>
          <p>
            <Value
              field={{ key: 'expectedCloseAt', type: 'date' }}
              record={record}
            />
          </p>
          <p>
            <Value field={{ key: 'resumeAt', type: 'date' }} record={record} />
          </p>
        </>,
        timeZone,
      );
      expect(await screen.findByText('2026-12-22')).toBeDefined();
      expect(screen.getByText('2027-01-05')).toBeDefined();
    },
  );
  it('still converts a time to the business time zone', async () => {
    const field = { key: 'closedAt', type: 'datetime' } as const;
    const record = {
      id: 'a',
      name: 'Deal',
      ownerId: 'rep',
      createdById: 'rep',
      createdAt: '',
      updatedAt: '',
      closedAt: '2026-12-22T00:00:00.000Z',
    };
    await render(<Value field={field} record={record} />);
    expect(await screen.findByText('2026-12-21 19:00')).toBeDefined();
  });
  it('names the old and new day of a date changed on the timeline', async () => {
    const record = {
      id: 'a',
      name: 'Deal',
      ownerId: 'rep',
      createdById: 'rep',
      createdAt: '',
      updatedAt: '',
    };
    await render(
      <HistoryChanges
        entity='opportunities'
        record={record}
        changes={{ expectedCloseAt: '2027-01-20T00:00:00.000Z' }}
        previous={{ expectedCloseAt: '2027-01-15T00:00:00.000Z' }}
        names={{}}
        fileNames={{}}
      />,
    );
    expect(await screen.findByText('2027-01-20')).toBeDefined();
    expect(screen.getByTitle('2027-01-15 → 2027-01-20')).toBeDefined();
  });
  it("shows a suggestion's close dates as the days they name", async () => {
    await render(
      <DealUpdates
        entry={{
          id: 'e',
          status: 'pending',
          createdAt: '2026-12-18T09:00:00.000Z',
          ai: {},
        }}
        updates={[
          {
            field: 'expectedCloseAt',
            value: '2027-03-31',
            reason: 'Launch in April',
            current: '2026-12-22',
          },
        ]}
        editable
        off={new Set()}
        onToggle={vi.fn()}
      />,
    );
    expect(await screen.findByText(/2027-03-31/u)).toBeDefined();
    expect(screen.getByText(/2026-12-22/u)).toBeDefined();
  });
  it('uses loaded user choices, record search for companies and task time for due dates', () => {
    expect(
      fieldEditor('leads', {
        key: 'ownerId',
        type: 'relation',
        relation: 'users',
      }),
    ).toEqual({ kind: 'choice' });
    expect(
      fieldEditor('contacts', {
        key: 'companyId',
        type: 'relation',
        relation: 'companies',
      }),
    ).toEqual({ kind: 'record', target: 'companies' });
    expect(fieldEditor('tasks', { key: 'dueAt', type: 'datetime' })).toEqual({
      kind: 'taskTime',
    });
  });
  it.each([
    'javascript:alert(1)',
    'data:text/html,unsafe',
    'file:///tmp/file',
    'https://[broken',
  ])('does not link an unsupported image %s', async (src) => {
    await render(<SafeImage src={src} alt='Diagram' />);
    expect(await screen.findByText('Diagram')).toBeDefined();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('img')).toBeNull();
  });
  it('keeps remote images opt-in and local thumbnails inline', async () => {
    await render(
      <>
        <SafeImage src='https://example.org/image' alt='Remote' />
        <SafeImage src='/chart' alt='Local' />
      </>,
    );
    expect((await screen.findByRole('link')).getAttribute('href')).toBe(
      'https://example.org/image',
    );
    expect(screen.getByRole('img').getAttribute('src')).toBe('/chart');
  });
  it('honors the download override for filenames, buttons and image previews', async () => {
    const onDownload = vi.fn();
    const file = {
      id: '1',
      name: 'notes.pdf',
      image: false,
      url: '/notes',
      downloadUrl: '/download',
    };
    const image = {
      ...file,
      id: '2',
      name: 'logo.png',
      image: true,
      url: '/logo',
    };
    await render(
      <AttachmentList files={[file, image]} onDownload={onDownload} />,
    );
    fireEvent.click(await screen.findByText(file.name));
    fireEvent.click(screen.getByLabelText('Download notes.pdf'));
    fireEvent.click(screen.getByLabelText('Preview logo.png'));
    fireEvent.click(await screen.findByLabelText('Download logo.png'));
    expect(onDownload.mock.calls).toEqual([[file], [file], [image]]);
    expect(screen.queryByRole('link')).toBeNull();
  });
  it('picks a local calendar date without converting it to UTC', async () => {
    const onPick = vi.fn();
    await render(
      <InlineDate
        language='en-US'
        value={localDay('2026-03-07')}
        onPick={onPick}
        defaultOpen
      />,
    );
    const day = await screen.findByRole('button', { name: /March 10/ });
    fireEvent.click(day);
    expect(onPick).toHaveBeenCalledWith('2026-03-10');
  });
  it.each([
    'zh-TW',
    'zh-CN',
    'en-US',
    'ko-KR',
    'fr-FR',
    'ja-JP',
    'es-ES',
    'pt-BR',
    'de-DE',
    'ru-RU',
    'vi-VN',
    'id-ID',
  ])('formats record lists and excerpts for %s', (language) => {
    const display =
      'A' +
      colon(language) +
      quote(language, ['B', 'C'].join(listSeparator(language)));
    expect(display).toBe(
      language.startsWith('zh') ? 'A：「B、C」' : 'A: “B, C”',
    );
  });
});
