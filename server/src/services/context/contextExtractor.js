/**
 * Extracts semantic DOM context around a violating element inside a Playwright page.
 */
export async function extractViolationContext(page, selector) {
  if (!selector) {
    return {
      pageTitle: (await page.title().catch(() => '')) || '',
      parentText: '',
      nearestHeading: '',
      surroundingText: '',
      imageSrc: '',
      tagName: '',
      formContext: false,
      navContext: false,
      checkoutContext: false,
    };
  }

  try {
    return await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) {
        return {
          pageTitle: document.title || '',
          parentText: '',
          nearestHeading: '',
          surroundingText: '',
          imageSrc: '',
          tagName: '',
          formContext: false,
          navContext: false,
          checkoutContext: false,
        };
      }

      const clean = (txt) => (txt || '').replace(/\s+/g, ' ').trim().slice(0, 300);
      const parentText = clean(el.parentElement?.innerText || el.parentElement?.textContent || '');

      let nearestHeading = '';
      const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
      for (const h of headings) {
        if (
          h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING ||
          h.contains(el)
        ) {
          nearestHeading = clean(h.textContent);
        }
      }
      if (!nearestHeading && headings[0]) {
        nearestHeading = clean(headings[0].textContent);
      }

      const container = el.closest('section, article, form, nav, header, main, footer, div') || el.parentElement;
      const surroundingText = clean(container?.innerText || container?.textContent || '');
      const imageSrc = el.tagName === 'IMG' ? el.getAttribute('src') || '' : '';

      const inForm = Boolean(el.closest('form'));
      const inNav = Boolean(el.closest('nav, header'));
      const combinedLower = `${surroundingText} ${parentText} ${el.outerHTML}`.toLowerCase();
      const checkoutContext = /checkout|payment|card|billing|cart|buy|order|pay/.test(combinedLower);

      const computed = window.getComputedStyle(el);
      const fontSizePx = parseFloat(computed.fontSize || '16');
      const fontWeightNum = parseInt(computed.fontWeight || '400', 10) || 400;
      const isLargeText = fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeightNum >= 700);

      // Walk up ancestors to resolve non-transparent background color
      let bgColor = computed.backgroundColor;
      let cursor = el;
      while (
        cursor &&
        (!bgColor || bgColor === 'transparent' || bgColor === 'rgba(0, 0, 0, 0)')
      ) {
        cursor = cursor.parentElement;
        if (cursor) {
          bgColor = window.getComputedStyle(cursor).backgroundColor;
        }
      }
      if (!bgColor || bgColor === 'transparent' || bgColor === 'rgba(0, 0, 0, 0)') {
        bgColor = 'rgb(255, 255, 255)';
      }

      const h1Text = clean(document.querySelector('h1')?.textContent || '');

      return {
        pageTitle: document.title || '',
        pageUrl: window.location.href,
        h1Text,
        parentText,
        nearestHeading,
        surroundingText,
        imageSrc,
        tagName: el.tagName.toLowerCase(),
        formContext: inForm,
        navContext: inNav,
        checkoutContext,
        foregroundColor: computed.color,
        backgroundColor: bgColor,
        isLargeText,
      };
    }, selector);
  } catch {
    return {
      pageTitle: '',
      parentText: '',
      nearestHeading: '',
      surroundingText: '',
      imageSrc: '',
      tagName: '',
      formContext: false,
      navContext: false,
      checkoutContext: false,
    };
  }
}
