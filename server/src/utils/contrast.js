const NAMED_COLORS = {
  black: [0, 0, 0],
  white: [255, 255, 255],
  red: [255, 0, 0],
  green: [0, 128, 0],
  blue: [0, 0, 255],
  gray: [128, 128, 128],
  grey: [128, 128, 128],
  silver: [192, 192, 192],
  navy: [0, 0, 128],
  teal: [0, 128, 128],
  purple: [128, 0, 128],
  yellow: [255, 255, 0],
  orange: [255, 165, 0],
  transparent: [255, 255, 255],
};

export function parseColor(input) {
  if (!input || typeof input !== 'string') return null;
  const raw = input.trim().toLowerCase();

  if (NAMED_COLORS[raw]) {
    const [r, g, b] = NAMED_COLORS[raw];
    return { r, g, b };
  }

  if (raw.startsWith('#')) {
    const hex = raw.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      if ([r, g, b].some(Number.isNaN)) return null;
      return { r, g, b };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if ([r, g, b].some(Number.isNaN)) return null;
      return { r, g, b };
    }
    return null;
  }

  const rgbMatch = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/.exec(raw);
  if (rgbMatch) {
    const r = Math.max(0, Math.min(255, Math.round(Number(rgbMatch[1]))));
    const g = Math.max(0, Math.min(255, Math.round(Number(rgbMatch[2]))));
    const b = Math.max(0, Math.min(255, Math.round(Number(rgbMatch[3]))));
    return { r, g, b };
  }

  return null;
}

export function rgbToHex({ r, g, b }) {
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function relativeLuminance({ r, g, b }) {
  const linearize = (channel) => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function contrastRatio(colorA, colorB) {
  const rgbA = typeof colorA === 'string' ? parseColor(colorA) : colorA;
  const rgbB = typeof colorB === 'string' ? parseColor(colorB) : colorB;
  if (!rgbA || !rgbB) return null;

  const lumA = relativeLuminance(rgbA);
  const lumB = relativeLuminance(rgbB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function rgbToHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h, s, l };
}

export function hslToRgb({ h, s, l }) {
  if (s === 0) {
    const val = Math.round(l * 255);
    return { r: val, g: val, b: val };
  }
  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  };
}

/**
 * Computes the closest foreground color (preserving hue/saturation) that reaches
 * at least targetRatio (default 4.5:1) against backgroundColor.
 * Prefers darkening on light backgrounds and lightening on dark backgrounds.
 */
export function findAccessibleColor(fgInput, bgInput, targetRatio = 4.5) {
  const fg = parseColor(fgInput);
  const bg = parseColor(bgInput) || { r: 255, g: 255, b: 255 };
  if (!fg) return null;

  const currentRatio = contrastRatio(fg, bg);
  if (currentRatio >= targetRatio) {
    return {
      hex: rgbToHex(fg),
      ratio: currentRatio,
      changed: false,
    };
  }

  const hsl = rgbToHsl(fg);
  const bgLum = relativeLuminance(bg);

  // Try darkening first when background has moderate-to-high luminance
  const searchDirection = (direction) => {
    let best = null;
    for (let step = 1; step <= 100; step++) {
      const candidateL =
        direction === 'darker'
          ? Math.max(0, hsl.l - (hsl.l * step) / 100)
          : Math.min(1, hsl.l + ((1 - hsl.l) * step) / 100);
      const candidateRgb = hslToRgb({ h: hsl.h, s: hsl.s, l: candidateL });
      const ratio = contrastRatio(candidateRgb, bg);
      if (ratio >= targetRatio) {
        best = {
          hex: rgbToHex(candidateRgb),
          ratio,
          changed: true,
          deltaL: Math.abs(candidateL - hsl.l),
        };
        break;
      }
    }
    return best;
  };

  const darker = searchDirection('darker');
  const lighter = searchDirection('lighter');

  let chosen = null;
  if (bgLum >= 0.18) {
    chosen = darker || lighter;
  } else {
    chosen = lighter || darker;
  }

  if (!chosen) {
    const fallback = bgLum >= 0.18 ? { r: 15, g: 23, b: 42 } : { r: 248, g: 250, b: 252 };
    return {
      hex: rgbToHex(fallback),
      ratio: contrastRatio(fallback, bg),
      changed: true,
    };
  }

  return {
    hex: chosen.hex,
    ratio: chosen.ratio,
    changed: true,
  };
}
