import * as cheerio from 'cheerio';
import { findAccessibleColor, contrastRatio, parseColor, rgbToHex } from '../../../utils/contrast.js';
import { createUnifiedDiff } from '../../../utils/diff.js';

function parseInlineStyle(styleStr = '') {
  const map = new Map();
  for (const decl of styleStr.split(';')) {
    const idx = decl.indexOf(':');
    if (idx === -1) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const val = decl.slice(idx + 1).trim();
    if (prop && val) map.set(prop, val);
  }
  return map;
}

function serializeInlineStyle(map) {
  return Array.from(map.entries())
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');
}

export function generateContrastFix(violation, context = {}) {
  const original = violation.html_snippet || '';
  const selector = violation.selector || '';
  const $ = cheerio.load(original || '<span></span>', null, false);
  const el = $.root().children().first();

  const styleMap = parseInlineStyle(el.attr('style') || '');
  const fgRaw = context.foregroundColor || styleMap.get('color') || '#8b949e';
  const bgRaw =
    context.backgroundColor ||
    styleMap.get('background-color') ||
    styleMap.get('background') ||
    '#ffffff';

  const targetRatio = context.isLargeText ? 3.0 : 4.5;
  const accessible = findAccessibleColor(fgRaw, bgRaw, targetRatio);
  if (!accessible) {
    return null;
  }

  const fgRgb = parseColor(fgRaw);
  const bgRgb = parseColor(bgRaw);
  const beforeRatio = fgRgb && bgRgb ? contrastRatio(fgRgb, bgRgb) : null;

  styleMap.set('color', accessible.hex);
  el.attr('style', serializeInlineStyle(styleMap));
  const fixed = $.html();

  return {
    fix_type: 'rule',
    selector,
    original_code: original,
    fixed_code: fixed,
    diff: createUnifiedDiff(original, fixed, selector || 'contrast'),
    patch: {
      selector,
      action: 'setStyle',
      property: 'color',
      value: accessible.hex,
    },
    explanation: `Adjusted foreground color from ${fgRgb ? rgbToHex(fgRgb) : fgRaw} (${beforeRatio ?? 'low'}:1) to ${accessible.hex} (${accessible.ratio}:1) on ${bgRgb ? rgbToHex(bgRgb) : bgRaw}.`,
  };
}
