import { isSameOrigin, normalizeUrl } from './urlUtils.js';
import { fetchRobotsPolicy } from './robotsCheck.js';
import { isAllowedPublicUrl } from '../../middleware/validateUrl.js';
import { launchBrowser } from '../../utils/browser.js';
import { logger } from '../../utils/logger.js';

const DEFAULT_USER_AGENT = 'WebAccessBot/1.0 (+https://webaccess.local; automated accessibility audit)';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Crawl up to maxPages same-origin pages using Playwright Chromium.
 * Invokes onPageLoaded(page, meta) for each page so accessibility checks run live on the rendered DOM.
 */
export async function crawlSite(rootUrl, options = {}) {
  const {
    maxPages = 20,
    pageTimeoutMs = 15000,
    rateLimitMs = 350,
    allowLocalhost = false,
    onPageLoaded = null,
    onProgress = null,
  } = options;

  const normalizedRoot = normalizeUrl(rootUrl);
  if (!normalizedRoot) {
    throw new Error('Invalid root URL for crawl');
  }

  const rootOrigin = new URL(normalizedRoot).origin;
  const robots = await fetchRobotsPolicy(rootOrigin, 'WebAccessBot');
  const effectiveDelay = Math.max(rateLimitMs, robots.crawlDelayMs || 0);

  const visited = new Set();
  const queue = [normalizedRoot];
  const crawledPages = [];

  const browser = await launchBrowser();

  try {
    const context = await browser.newContext({
      userAgent: DEFAULT_USER_AGENT,
      viewport: { width: 1280, height: 800 },
    });

    while (queue.length > 0 && crawledPages.length < maxPages) {
      const currentUrl = queue.shift();
      if (!currentUrl || visited.has(currentUrl)) continue;
      visited.add(currentUrl);

      if (!isSameOrigin(currentUrl, rootOrigin)) continue;
      if (!allowLocalhost && !isAllowedPublicUrl(currentUrl).valid) continue;
      if (!robots.isAllowed(currentUrl)) {
        logger.info(`Skipping disallowed URL by robots.txt: ${currentUrl}`);
        continue;
      }

      const page = await context.newPage();
      page.setDefaultTimeout(pageTimeoutMs);

      try {
        await page.goto(currentUrl, { waitUntil: 'domcontentloaded', timeout: pageTimeoutMs });
        await page.waitForLoadState('networkidle', { timeout: 3500 }).catch(() => {});

        const title = (await page.title()) || currentUrl;
        const html = await page.content();

        const rawLinks = await page.evaluate(() =>
          Array.from(document.querySelectorAll('a[href]')).map((el) => el.getAttribute('href') || ''),
        );

        for (const href of rawLinks) {
          const nextUrl = normalizeUrl(href, currentUrl);
          if (
            nextUrl &&
            isSameOrigin(nextUrl, rootOrigin) &&
            !visited.has(nextUrl) &&
            !queue.includes(nextUrl) &&
            visited.size + queue.length < maxPages * 3
          ) {
            queue.push(nextUrl);
          }
        }

        let inspection = null;
        if (onPageLoaded) {
          inspection = await onPageLoaded(page, {
            url: currentUrl,
            title,
            html,
            index: crawledPages.length,
          });
        }

        crawledPages.push({
          url: currentUrl,
          title,
          html,
          inspection,
        });

        if (onProgress) {
          await onProgress({
            crawledCount: crawledPages.length,
            queuedCount: queue.length,
            maxPages,
          });
        }
      } catch (err) {
        logger.warn(`Failed to crawl ${currentUrl}: ${err.message}`);
      } finally {
        await page.close().catch(() => {});
      }

      if (queue.length > 0 && crawledPages.length < maxPages && effectiveDelay > 0) {
        await sleep(effectiveDelay);
      }
    }

    await context.close().catch(() => {});
  } finally {
    await browser.close().catch(() => {});
  }

  return crawledPages;
}
