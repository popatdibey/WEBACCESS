/**
 * Automated focus visibility audit (WCAG 2.4.7 Focus Visible).
 * Checks whether focusable controls render a visible outline, box-shadow, or border/background contrast change on focus.
 */
export async function runFocusTest(page, options = {}) {
  const maxInspect = options.maxInspect || 30;

  const missingFocusElements = await page.evaluate((limit) => {
    const selector = 'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex="0"]';
    const candidates = Array.from(document.querySelectorAll(selector))
      .filter((el) => {
        const s = window.getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return (
          s.display !== 'none' &&
          s.visibility !== 'hidden' &&
          !el.hasAttribute('disabled') &&
          r.width > 0 &&
          r.height > 0
        );
      })
      .slice(0, limit);

    const buildSelector = (el) => {
      if (el.id) return `#${el.id}`;
      const tag = el.tagName.toLowerCase();
      const cls =
        typeof el.className === 'string' && el.className.trim()
          ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
          : '';
      return `${tag}${cls}`;
    };

    const results = [];

    for (const el of candidates) {
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      const before = window.getComputedStyle(el);
      const beforeOutline = `${before.outlineStyle}:${before.outlineWidth}:${before.outlineColor}`;
      const beforeShadow = before.boxShadow;
      const beforeBorder = `${before.borderTopColor}:${before.borderRightColor}:${before.borderBottomColor}:${before.borderLeftColor}`;
      const beforeBg = before.backgroundColor;

      el.focus({ preventScroll: true });
      const after = window.getComputedStyle(el);
      const hasOutline = after.outlineStyle !== 'none' && parseFloat(after.outlineWidth || '0') > 0;
      const afterOutline = `${after.outlineStyle}:${after.outlineWidth}:${after.outlineColor}`;
      const afterShadow = after.boxShadow;
      const afterBorder = `${after.borderTopColor}:${after.borderRightColor}:${after.borderBottomColor}:${after.borderLeftColor}`;
      const afterBg = after.backgroundColor;

      const changedShadow = afterShadow !== beforeShadow && afterShadow !== 'none';
      const changedBorder = afterBorder !== beforeBorder;
      const changedBg = afterBg !== beforeBg;
      const changedOutline = hasOutline || (afterOutline !== beforeOutline && hasOutline);

      if (!changedOutline && !changedShadow && !changedBorder && !changedBg) {
        results.push({
          rule_id: 'focus-visible-missing',
          wcag_criterion: '2.4.7',
          severity: 'serious',
          selector: buildSelector(el),
          html_snippet: el.outerHTML.slice(0, 320),
          description:
            'Focusable control has no visible focus indicator (outline: none or 0px with no shadow, border, or background change).',
        });
      }
    }

    return results;
  }, maxInspect);

  return missingFocusElements;
}
