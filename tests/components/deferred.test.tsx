import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { deferred } from '../../client/components/crm/deferred.js';

const Panel = ({ name }: { name: string }) => <p>Panel {name}</p>;

describe('a deferred component', () => {
  it('shows a spinner while its code loads, and none once it has', async () => {
    const load = vi.fn(async () => Panel);
    const Tab = deferred(load);
    const first = render(<Tab name='a' />);
    expect(screen.getByRole('status')).toBeTruthy();
    expect(await screen.findByText('Panel a')).toBeTruthy();
    first.unmount();
    render(<Tab name='b' />);
    expect(screen.getByText('Panel b')).toBeTruthy();
    expect(screen.queryByRole('status')).toBe(null);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('is drawn at once when preloaded, and asks again after a failure', async () => {
    const load = vi
      .fn<() => Promise<typeof Panel>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(Panel);
    const Tab = deferred(load);
    Tab.preload();
    await new Promise((done) => setTimeout(done));
    Tab.preload();
    await new Promise((done) => setTimeout(done));
    expect(load).toHaveBeenCalledTimes(2);
    render(<Tab name='c' />);
    expect(screen.getByText('Panel c')).toBeTruthy();
    expect(screen.queryByRole('status')).toBe(null);
  });
});
