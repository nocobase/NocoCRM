import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useKeyboardFit } from '../../client/components/crm/keyboard-fit.js';

// What a phone reports: the visual viewport shrinks when its keyboard opens,
// the window (the layout viewport) does not.
class FakeViewport extends EventTarget {
  height = 844;
  offsetTop = 0;
  scale = 1;
}
const original = Object.getOwnPropertyDescriptor(window, 'visualViewport');
afterEach(() => {
  if (original) Object.defineProperty(window, 'visualViewport', original);
  else Reflect.deleteProperty(window, 'visualViewport');
});
function install(): FakeViewport {
  const view = new FakeViewport();
  Object.defineProperty(window, 'visualViewport', {
    configurable: true,
    value: view,
  });
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    value: 844,
  });
  return view;
}

describe('a dialog above the phone keyboard', () => {
  it('changes nothing without a keyboard', () => {
    install();
    expect(
      renderHook(() => useKeyboardFit(null)).result.current,
    ).toBeUndefined();
  });
  it('fits the dialog into what the keyboard leaves, and lets go when it closes', () => {
    const view = install();
    const { result } = renderHook(() => useKeyboardFit(null));
    act(() => {
      view.height = 500;
      view.offsetTop = 20;
      view.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toEqual({ top: '270px', maxHeight: '484px' });
    act(() => {
      view.height = 844;
      view.offsetTop = 0;
      view.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toBeUndefined();
  });
  it('leaves a pinch zoom alone', () => {
    const view = install();
    const { result } = renderHook(() => useKeyboardFit(null));
    act(() => {
      view.height = 422;
      view.scale = 2;
      view.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toBeUndefined();
  });
});
