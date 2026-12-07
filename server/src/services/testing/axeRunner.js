import fs from 'fs';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const AXE_PATH = require.resolve('axe-core/axe.min.js');
const AXE_SOURCE = fs.readFileSync(AXE_PATH, 'utf8');

export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const RULE_CRITERION_FALLBACK = {
  'image-alt': '1.1.1',
  'color-contrast': '1.4.3',
  'label': '3.3.2',
  'button-name': '4.1.2',
  'link-name': '2.4.4',
  'html-has-lang': '3.1.1',
  'document-title': '2.4.2',
  'bypass': '2.4.1',
  'focus-order-semantics': '2.4.3',
};

export function extractWcagCriterion(tags = [], ruleId = '') {
  for (const tag of tags) {
    const match = /^wcag(\d)(\d)(\d+)$/.exec(tag);
    if (match) {
      return `${match[1]}.${match[2]}.${match[3]}`;
    }
  }
  return RULE_CRITERION_FALLBACK[ruleId] || '4.1.2';
}

/**
 * Injects axe-core into a Playwright page and executes WCAG 2.2 Level A & AA checks.
 */
export async function runAxeOnPage(page, options = {}) {
  const tags = options.tags || WCAG_TAGS;

  const hasAxe = await page.evaluate(() => Boolean(window.axe));
  if (!hasAxe) {
    await page.addScriptTag({ content: AXE_SOURCE });
  }

  const rawResults = await page.evaluate(async (activeTags) => {
    return window.axe.run(document, {
      runOnly: {
        type: 'tag',
        values: activeTags,
      },
    });
  }, tags);

  const normalizedViolations = [];
  for (const violation of rawResults.violations || []) {
    const wcagCriterion = extractWcagCriterion(violation.tags, violation.id);
    for (const node of violation.nodes || []) {
      const selector = Array.isArray(node.target) ? node.target.join(' ') : String(node.target || '');
      normalizedViolations.push({
        rule_id: violation.id,
        wcag_criterion: wcagCriterion,
        severity: violation.impact || 'moderate',
        selector,
        html_snippet: node.html || '',
        help: violation.help || '',
        description: violation.description || '',
        failureSummary: node.failureSummary || '',
        tags: violation.tags || [],
      });
    }
  }

  return {
    violations: normalizedViolations,
    passesCount: (rawResults.passes || []).length,
    incompleteCount: (rawResults.incomplete || []).length,
    raw: rawResults,
  };
}
