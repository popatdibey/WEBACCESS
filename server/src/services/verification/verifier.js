import { launchBrowser } from '../../utils/browser.js';
import { runAxeOnPage, WCAG_TAGS } from '../testing/axeRunner.js';
import { applyFixInPage } from './applyFix.js';
import { compareResults } from './compareResults.js';

async function loadIsolatedCopy(context, html) {
  const page = await context.newPage();
  // Block outbound mutations or slow external assets during isolated copy verification
  await page.route('**/*', (route) => {
    const reqUrl = route.request().url();
    if (reqUrl.startsWith('data:') || reqUrl.startsWith('about:') || reqUrl.startsWith('blob:')) {
      return route.continue();
    }
    return route.abort();
  });
  await page.setContent(html, { waitUntil: 'domcontentloaded' });
  return page;
}

/**
 * Verifies a single fix on a fresh copy of the page HTML without touching the live site.
 */
export async function verifyFix({ html, violation, fix, tags = WCAG_TAGS, browser: sharedBrowser = null }) {
  if (!fix || fix.fix_type === 'manual' || !fix.patch) {
    return {
      verification_result: 'PENDING',
      recommended: false,
      beforeTotalCount: 0,
      afterTotalCount: 0,
      newViolations: [],
    };
  }

  const ownsBrowser = !sharedBrowser;
  const browser = sharedBrowser || (await launchBrowser());

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });

    const beforePage = await loadIsolatedCopy(context, html);
    const beforeAxe = await runAxeOnPage(beforePage, { tags });
    await beforePage.close();

    const afterPage = await loadIsolatedCopy(context, html);
    const applied = await applyFixInPage(afterPage, fix);
    const afterAxe = await runAxeOnPage(afterPage, { tags });
    const patchedHtml = await afterPage.content();
    await afterPage.close();

    await context.close();

    const comparison = compareResults(violation, beforeAxe.violations, afterAxe.violations);
    return {
      ...comparison,
      applied,
      patchedHtml,
    };
  } finally {
    if (ownsBrowser) {
      await browser.close().catch(() => {});
    }
  }
}

/**
 * Batch-verifies all generated fixes for a single page HTML snapshot using one Chromium instance.
 */
export async function verifyFixesForPage(html, violationFixPairs = [], tags = WCAG_TAGS) {
  const verifyCandidates = violationFixPairs.filter(
    ({ fix }) => fix && fix.fix_type !== 'manual' && Boolean(fix.patch),
  );
  if (verifyCandidates.length === 0) {
    return [];
  }

  const browser = await launchBrowser();
  const results = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const beforePage = await loadIsolatedCopy(context, html);
    const beforeAxe = await runAxeOnPage(beforePage, { tags });
    await beforePage.close();

    for (const { violation, fix } of verifyCandidates) {
      const afterPage = await loadIsolatedCopy(context, html);
      const applied = await applyFixInPage(afterPage, fix);
      const afterAxe = await runAxeOnPage(afterPage, { tags });
      await afterPage.close();

      const comparison = compareResults(violation, beforeAxe.violations, afterAxe.violations);
      results.push({
        fixId: fix.id,
        violationId: violation.id,
        applied,
        ...comparison,
      });
    }

    await context.close();
  } finally {
    await browser.close().catch(() => {});
  }

  return results;
}
