import * as cheerio from 'cheerio';
import { createUnifiedDiff, humanizeIdentifier } from '../../../utils/diff.js';

export function deriveInputLabel(el, context = {}) {
  const placeholder = el.attr('placeholder');
  if (placeholder && placeholder.trim()) return placeholder.trim();

  const name = el.attr('name');
  if (name && name.trim()) return humanizeIdentifier(name);

  const id = el.attr('id');
  if (id && id.trim()) return humanizeIdentifier(id);

  const cls = el.attr('class');
  if (cls && cls.trim()) {
    const firstClass = cls.trim().split(/\s+/).find((c) => c.length > 2 && !c.startsWith('wa-'));
    if (firstClass) return humanizeIdentifier(firstClass);
  }

  const type = el.attr('type');
  if (type && type !== 'text') {
    return `${humanizeIdentifier(type)} field`;
  }

  if (context.nearestHeading) {
    return `${context.nearestHeading} input`;
  }

  return 'Text input';
}

export function generateLabelFix(violation, context = {}) {
  const original = violation.html_snippet || '<input type="text">';
  const selector = violation.selector || 'input';
  const $ = cheerio.load(original, null, false);
  const el = $.root().children().first();

  const label = deriveInputLabel(el, context);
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
    explanation: `Added aria-label="${label}" derived from form field metadata so screen readers announce the input purpose.`,
  };
}
