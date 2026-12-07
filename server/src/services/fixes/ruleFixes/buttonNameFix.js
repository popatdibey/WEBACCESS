import * as cheerio from 'cheerio';
import { createUnifiedDiff, humanizeIdentifier } from '../../../utils/diff.js';

const ICON_KEYWORDS = [
  ['search', 'Search'],
  ['close', 'Close'],
  ['dismiss', 'Close'],
  ['menu', 'Open menu'],
  ['hamburger', 'Open menu'],
  ['nav', 'Toggle navigation'],
  ['submit', 'Submit'],
  ['send', 'Send'],
  ['delete', 'Delete'],
  ['trash', 'Delete'],
  ['remove', 'Remove'],
  ['edit', 'Edit'],
  ['save', 'Save'],
  ['next', 'Next'],
  ['prev', 'Previous'],
  ['back', 'Back'],
  ['cart', 'Shopping cart'],
  ['settings', 'Settings'],
  ['user', 'Account'],
  ['play', 'Play'],
  ['pause', 'Pause'],
];

export function deriveButtonName(el, $, context = {}) {
  const title = el.attr('title');
  if (title && title.trim()) return title.trim();

  const value = el.attr('value');
  if (value && value.trim()) return value.trim();

  const name = el.attr('name');
  if (name && name.trim()) return humanizeIdentifier(name);

  const id = el.attr('id');
  if (id && id.trim()) return humanizeIdentifier(id);

  const href = el.attr('href');
  if (href && href.trim() && href !== '#') {
    const cleanHref = href.replace(/^https?:\/\//, '').replace(/[/?#].*$/, '');
    if (cleanHref) return `Go to ${cleanHref}`;
  }

  const classBlob = [
    el.attr('class') || '',
    ...el.find('*').map((_, child) => $(child).attr('class') || '').get(),
  ]
    .join(' ')
    .toLowerCase();

  for (const [keyword, label] of ICON_KEYWORDS) {
    if (classBlob.includes(keyword)) return label;
  }

  const cls = el.attr('class');
  if (cls && cls.trim()) {
    const firstClass = cls.trim().split(/\s+/).find((c) => c.length > 2 && !c.startsWith('btn'));
    if (firstClass) return humanizeIdentifier(firstClass);
  }

  if (context.nearestHeading) {
    return `${context.nearestHeading} action`;
  }

  return 'Action button';
}

export function generateButtonNameFix(violation, context = {}) {
  const original = violation.html_snippet || '<button></button>';
  const selector = violation.selector || 'button';
  const $ = cheerio.load(original, null, false);
  const el = $.root().children().first();

  const label = deriveButtonName(el, $, context);
  el.attr('aria-label', label);
  const fixed = $.html();

  return {
    fix_type: 'rule',
    selector,
    original_code: original,
    fixed_code: fixed,
    diff: createUnifiedDiff(original, fixed, selector),
    patch: {
      selector,
      action: 'setAttribute',
      attribute: 'aria-label',
      value: label,
    },
    explanation: `Added accessible button label aria-label="${label}".`,
  };
}
