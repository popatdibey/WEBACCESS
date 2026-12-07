/**
 * Automated keyboard navigation audit using Playwright Tab key presses.
 * Detects keyboard traps (WCAG 2.1.2) and unreachable interactive controls (WCAG 2.1.1).
 */
export async function runKeyboardTest(page, options = {}) {
  const maxTabs = options.maxTabs || 55;
  const findings = [];

  const interactiveControls = await page.evaluate(() => {
    const selector =
      'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="link"], [onclick], [tabindex]:not([tabindex^="-"])';
    const els = Array.from(document.querySelectorAll(selector));

    const buildSelector = (el) => {
      if (el.id) return `#${el.id}`;
      const tag = el.tagName.toLowerCase();
      const cls =
        typeof el.className === 'string' && el.className.trim()
          ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
          : '';
      return `${tag}${cls}`;
    };

    return els
      .filter((el) => {
        const style = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return (
          style.display !== 'none' &&
          style.visibility !== 'hidden' &&
          !el.hasAttribute('disabled') &&
          rect.width > 0 &&
          rect.height > 0
        );
      })
      .map((el, idx) => {
        if (!el.dataset.waKeyId) {
          el.dataset.waKeyId = `wa-k-${idx}`;
        }
        return {
          keyId: el.dataset.waKeyId,
          selector: buildSelector(el),
          html: el.outerHTML.slice(0, 320),
          tabIndexAttr: el.getAttribute('tabindex'),
        };
      });
  });

  if (interactiveControls.length === 0) {
    return findings;
  }

  // Blur active element so Tab traversal starts from top of document
  await page.evaluate(() => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    document.body.focus();
  });

  const visitedKeyIds = new Set();
  const focusHistory = [];
  const steps = Math.min(interactiveControls.length + 12, maxTabs);
  let trapDetected = null;

  for (let i = 0; i < steps; i++) {
    await page.keyboard.press('Tab');

    const active = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) {
        return null;
      }
      const id = el.dataset?.waKeyId || (el.id ? `#${el.id}` : el.tagName.toLowerCase());
      return {
        keyId: el.dataset?.waKeyId || null,
        identity: id,
        selector: el.id ? `#${el.id}` : el.tagName.toLowerCase(),
        html: el.outerHTML.slice(0, 320),
      };
    });

    if (active) {
      if (active.keyId) visitedKeyIds.add(active.keyId);
      focusHistory.push(active);

      // Detect repeating single-element trap (3+ consecutive Tab presses stuck on same element)
      const len = focusHistory.length;
      if (
        !trapDetected &&
        len >= 4 &&
        focusHistory[len - 1].identity === focusHistory[len - 2].identity &&
        focusHistory[len - 2].identity === focusHistory[len - 3].identity &&
        focusHistory[len - 3].identity === focusHistory[len - 4].identity &&
        interactiveControls.length > 1
      ) {
        trapDetected = active;
      }

      // Detect tight 2-element modal/widget trap when there are > 4 controls on page
      if (
        !trapDetected &&
        len >= 6 &&
        interactiveControls.length > 4 &&
        focusHistory[len - 1].identity === focusHistory[len - 3].identity &&
        focusHistory[len - 3].identity === focusHistory[len - 5].identity &&
        focusHistory[len - 2].identity === focusHistory[len - 4].identity &&
        focusHistory[len - 4].identity === focusHistory[len - 6].identity &&
        focusHistory[len - 1].identity !== focusHistory[len - 2].identity
      ) {
        trapDetected = active;
      }
    }
  }

  if (trapDetected) {
    findings.push({
      rule_id: 'keyboard-trap',
      wcag_criterion: '2.1.2',
      severity: 'critical',
      selector: trapDetected.selector,
      html_snippet: trapDetected.html,
      description: 'Keyboard focus became trapped on this element or tight loop during Tab navigation.',
    });
  }

  for (const ctrl of interactiveControls) {
    if (!visitedKeyIds.has(ctrl.keyId)) {
      findings.push({
        rule_id: 'keyboard-unreachable',
        wcag_criterion: '2.1.1',
        severity: 'serious',
        selector: ctrl.selector,
        html_snippet: ctrl.html,
        description:
          'Interactive element is visible and enabled but could not be reached via Tab keyboard navigation.',
      });
    }
  }

  // Cleanup temporary dataset attributes so DOM stays clean
  await page.evaluate(() => {
    document.querySelectorAll('[data-wa-key-id]').forEach((el) => {
      delete el.dataset.waKeyId;
    });
  });

  return findings;
}
