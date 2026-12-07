import {
  parseColor,
  contrastRatio,
  findAccessibleColor,
  rgbToHsl,
} from '../src/utils/contrast.js';

describe('WebAccess WCAG Contrast Utility', () => {
  test('parses hex, rgb, rgba, and named colors', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseColor('#0f172a')).toEqual({ r: 15, g: 23, b: 42 });
    expect(parseColor('rgb(30, 41, 59)')).toEqual({ r: 30, g: 41, b: 59 });
    expect(parseColor('rgba(15, 23, 42, 0.9)')).toEqual({ r: 15, g: 23, b: 42 });
    expect(parseColor('black')).toEqual({ r: 0, g: 0, b: 0 });
    expect(parseColor('invalid')).toBeNull();
  });

  test('computes accurate WCAG contrast ratios', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBe(21);
    expect(contrastRatio('#ffffff', '#ffffff')).toBe(1);
    expect(contrastRatio('#8b949e', '#ffffff')).toBeLessThan(4.5);
  });

  test('computes a darker shade >= 4.5:1 on light backgrounds while preserving hue', () => {
    const result = findAccessibleColor('#3b82f6', '#ffffff', 4.5);
    expect(result).not.toBeNull();
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
    expect(result.changed).toBe(true);

    const origHsl = rgbToHsl(parseColor('#3b82f6'));
    const nextHsl = rgbToHsl(parseColor(result.hex));
    expect(Math.abs(origHsl.h - nextHsl.h)).toBeLessThan(0.03);
  });

  test('computes a lighter shade >= 4.5:1 on dark backgrounds', () => {
    const result = findAccessibleColor('#475569', '#0f172a', 4.5);
    expect(result).not.toBeNull();
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(result.hex, '#0f172a')).toBeGreaterThanOrEqual(4.5);
  });
});
