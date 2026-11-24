import { describe, expect, it } from 'vitest';
import { getBreakpoint } from '@/motion/media';

describe('getBreakpoint', () => {
  it.each([
    [390, 'mobile'],
    [767, 'mobile'],
    [768, 'tablet'],
    [1023, 'tablet'],
    [1024, 'desktop'],
    [1439, 'desktop'],
    [1440, 'wide'],
    [1920, 'wide'],
  ] as const)('%ipx → %s', (width, expected) => {
    expect(getBreakpoint(width)).toBe(expected);
  });
});
