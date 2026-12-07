import http from 'http';
import { launchBrowser } from '../src/utils/browser.js';
import { normalizeUrl, isSameOrigin, shouldSkipUrl } from '../src/services/crawler/urlUtils.js';
import { parseRobotsTxt } from '../src/services/crawler/robotsCheck.js';
import { crawlSite } from '../src/services/crawler/crawler.js';
import { runAxeOnPage } from '../src/services/testing/axeRunner.js';
import { runKeyboardTest } from '../src/services/testing/keyboardTest.js';
import { runFocusTest } from '../src/services/testing/focusTest.js';
import { runScanJob } from '../src/jobs/scanQueue.js';
import { ScanModel } from '../src/models/scan.model.js';
import { ViolationModel } from '../src/models/violation.model.js';
import { PageModel } from '../src/models/page.model.js';

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      if (req.url === '/robots.txt') {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('User-agent: *\nDisallow: /private\n');
        return;
      }
      if (req.url === '/private') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end('<html><body><h1>Private</h1></body></html>');
        return;
      }
      if (req.url === '/about') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
          <!doctype html>
          <html lang="en">
            <head><title>About Test</title></head>
            <body>
              <h1>About</h1>
              <button style="outline: none;" id="nofocus-btn">Click me</button>
              <div role="button" onclick="void(0)" id="unreachable-div">Fake button</div>
            </body>
          </html>
        `);
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(`
        <!doctype html>
        <html>
          <head><title>Home Test</title></head>
          <body>
            <h1>Welcome</h1>
            <img src="/hero.png" />
            <a href="/about">About</a>
            <a href="/private">Private</a>
            <a href="mailto:test@example.org">Email</a>
            <a href="/brochure.pdf">PDF</a>
            <a href="https://external.example.com">External</a>
            <form>
              <input type="text" name="card_number" id="card-input" />
              <button type="submit">Pay</button>
            </form>
          </body>
        </html>
      `);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

describe('WebAccess Phase 2 Crawler & Accessibility Testing', () => {
  test('urlUtils skips non-http schemes and binary assets and enforces same-origin', () => {
    expect(shouldSkipUrl('mailto:info@example.org')).toBe(true);
    expect(shouldSkipUrl('tel:+15551234')).toBe(true);
    expect(shouldSkipUrl('/doc/guide.pdf')).toBe(true);
    expect(normalizeUrl('/about/', 'https://example.org/home')).toBe('https://example.org/about');
    expect(isSameOrigin('https://example.org/about', 'https://example.org')).toBe(true);
    expect(isSameOrigin('https://other.org/about', 'https://example.org')).toBe(false);
  });

  test('robotsCheck respects Disallow and Crawl-delay directives', () => {
    const policy = parseRobotsTxt(
      'User-agent: *\nDisallow: /admin\nAllow: /admin/public\nCrawl-delay: 1',
      'WebAccessBot',
    );
    expect(policy.isAllowed('https://example.org/admin/secret')).toBe(false);
    expect(policy.isAllowed('https://example.org/admin/public')).toBe(true);
    expect(policy.isAllowed('https://example.org/about')).toBe(true);
    expect(policy.crawlDelayMs).toBe(1000);
  });

  test('crawler respects robots.txt, same-origin, and detects axe + keyboard + focus violations', async () => {
    const { server, baseUrl } = await startTestServer();
    try {
      const crawled = await crawlSite(baseUrl, {
        maxPages: 5,
        rateLimitMs: 10,
        allowLocalhost: true,
        onPageLoaded: async (page) => {
          const axe = await runAxeOnPage(page);
          const kb = await runKeyboardTest(page);
          const focus = await runFocusTest(page);
          return { axe: axe.violations, kb, focus };
        },
      });

      const urls = crawled.map((c) => new URL(c.url).pathname);
      expect(urls).toContain('/');
      expect(urls).toContain('/about');
      expect(urls).not.toContain('/private');

      const homeInspection = crawled.find((c) => new URL(c.url).pathname === '/').inspection;
      const homeRuleIds = homeInspection.axe.map((v) => v.rule_id);
      expect(homeRuleIds).toContain('image-alt');
      expect(homeRuleIds).toContain('html-has-lang');
      expect(homeRuleIds).toContain('label');

      const aboutInspection = crawled.find((c) => new URL(c.url).pathname === '/about').inspection;
      expect(aboutInspection.kb.some((v) => v.rule_id === 'keyboard-unreachable')).toBe(true);
      expect(aboutInspection.focus.some((v) => v.rule_id === 'focus-visible-missing')).toBe(true);
    } finally {
      server.close();
    }
  }, 30000);

  test('runScanJob saves crawled pages and contextualized violations to database', async () => {
    const { server, baseUrl } = await startTestServer();
    try {
      const scan = await ScanModel.create({ url: baseUrl });
      await runScanJob(scan.id, baseUrl, { maxPages: 3, rateLimitMs: 10, allowLocalhost: true });

      const updated = await ScanModel.findById(scan.id);
      expect(updated.status).toBe('completed');
      expect(updated.progress).toBe(100);
      expect(Number(updated.score)).toBeGreaterThan(0);

      const pages = await PageModel.findByScanId(scan.id);
      expect(pages.length).toBe(2);

      const violations = await ViolationModel.findByScanId(scan.id);
      expect(violations.length).toBeGreaterThanOrEqual(4);
      expect(violations.some((v) => v.rule_id === 'image-alt' && v.explanation.length > 10)).toBe(true);
    } finally {
      server.close();
    }
  }, 30000);

  test('keyboardTest detects a real keyboard trap', async () => {
    const browser = await launchBrowser();
    try {
      const page = await browser.newPage();
      await page.setContent(`
        <!doctype html>
        <html lang="en">
          <head><title>Trap</title></head>
          <body>
            <button id="first">First</button>
            <button id="trap">Trapped</button>
            <button id="after">After</button>
            <script>
              const trap = document.getElementById('trap');
              trap.addEventListener('keydown', (e) => {
                if (e.key === 'Tab') {
                  e.preventDefault();
                  trap.focus();
                }
              });
            </script>
          </body>
        </html>
      `);
      const findings = await runKeyboardTest(page);
      expect(findings.some((f) => f.rule_id === 'keyboard-trap')).toBe(true);
      expect(findings.some((f) => f.rule_id === 'keyboard-unreachable')).toBe(true);
    } finally {
      await browser.close();
    }
  }, 20000);
});
