import { createUnifiedDiff } from '../../../utils/diff.js';

export function deriveDocumentTitle(context = {}, pageUrl = '') {
  if (context.h1Text && context.h1Text.trim()) {
    return context.h1Text.trim().slice(0, 120);
  }
  if (context.nearestHeading && context.nearestHeading.trim()) {
    return context.nearestHeading.trim().slice(0, 120);
  }
  if (context.pageTitle && context.pageTitle.trim() && !context.pageTitle.startsWith('http')) {
    return context.pageTitle.trim().slice(0, 120);
  }
  if (pageUrl) {
    try {
      const parsed = new URL(pageUrl);
      const pathPart = parsed.pathname.replace(/^\//, '').replace(/[-_/]+/g, ' ').trim();
      return pathPart ? `${parsed.hostname} — ${pathPart}` : `${parsed.hostname} — Home`;
    } catch {
      // ignore invalid URL
    }
  }
  return 'Web Page';
}

export function generateTitleFix(violation, context = {}) {
  const original = violation.html_snippet || '<head></head>';
  const titleText = deriveDocumentTitle(context, context.pageUrl || '');
  const titleTag = `<title>${titleText}</title>`;

  let fixed = original;
  if (/<title\b[^>]*>[\s\S]*?<\/title>/i.test(original)) {
    fixed = original.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, titleTag);
  } else if (/<\/head>/i.test(original)) {
    fixed = original.replace(/<\/head>/i, `  ${titleTag}\n</head>`);
  } else if (/<head\b[^>]*>/i.test(original)) {
    fixed = original.replace(/<head\b([^>]*)>/i, `<head$1>${titleTag}`);
  } else {
    fixed = `<head>${titleTag}</head>`;
  }

  return {
    fix_type: 'rule',
    selector: 'head',
    original_code: original,
    fixed_code: fixed,
    diff: createUnifiedDiff(original, fixed, 'document-title'),
    patch: {
      selector: 'head',
      action: 'setTitle',
      value: titleText,
    },
    explanation: `Added descriptive <title>${titleText}</title> derived from the main page heading.`,
  };
}
