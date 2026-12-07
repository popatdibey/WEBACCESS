import * as cheerio from 'cheerio';
import { createUnifiedDiff } from '../../../utils/diff.js';

export function generateLangFix(violation, context = {}) {
  const original = violation.html_snippet || '<html>';
  const selector = violation.selector || 'html';
  const lang = context.detectedLang || 'en';

  let fixed;
  if (/<html\b[^>]*>/i.test(original)) {
    const $ = cheerio.load(original, null, false);
    const htmlEl = $('html').first();
    if (htmlEl.length > 0) {
      htmlEl.attr('lang', lang);
      fixed = $.html();
    } else {
      fixed = original.replace(/<html\b/i, `<html lang="${lang}"`);
    }
  } else {
    fixed = `<html lang="${lang}">`;
  }

  return {
    fix_type: 'rule',
    selector: 'html',
    original_code: original,
    fixed_code: fixed,
    diff: createUnifiedDiff(original, fixed, selector),
    patch: {
      selector: 'html',
      action: 'setAttribute',
      attribute: 'lang',
      value: lang,
    },
    explanation: `Set lang="${lang}" on the root <html> element so screen readers select the correct language rules.`,
  };
}
