import { render, screen, fireEvent } from '@testing-library/react';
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

describe('CRM display controls', () => {
  it.each([
    'javascript:alert(1)',
    'data:text/html,unsafe',
    'file:///tmp/file',
    'https://[broken',
  ])('does not link an unsupported image %s', (src) => {
    render(<SafeImage src={src} alt='Diagram' />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('Diagram')).toBeDefined();
  });
  it('keeps remote images opt-in and local thumbnails inline', () => {
    render(
      <>
        <SafeImage src='https://example.org/image' alt='Remote' />
        <SafeImage src='/chart' alt='Local' />
      </>,
    );
    expect(screen.getByRole('link').getAttribute('href')).toBe(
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
    render(<AttachmentList files={[file, image]} onDownload={onDownload} />);
    fireEvent.click(screen.getByText(file.name));
    fireEvent.click(screen.getByLabelText('Download notes.pdf'));
    fireEvent.click(screen.getByLabelText('Preview logo.png'));
    fireEvent.click(await screen.findByLabelText('Download logo.png'));
    expect(onDownload.mock.calls).toEqual([[file], [file], [image]]);
    expect(screen.queryByRole('link')).toBeNull();
  });
  it('picks a local calendar date without converting it to UTC', async () => {
    const onPick = vi.fn();
    render(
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
