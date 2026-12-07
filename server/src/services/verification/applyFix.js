import * as cheerio from 'cheerio';

/**
 * Applies a fix patch to an HTML string copy (used for diff previews and offline verification).
 */
export function applyFixToHtml(html, fix) {
  if (!html || !fix) return html;
  const $ = cheerio.load(html);
  const patch = fix.patch;

  if (patch && patch.action === 'setTitle') {
    let titleEl = $('head title').first();
    if (titleEl.length === 0) {
      if ($('head').length === 0) {
        $('html').prepend('<head></head>');
      }
      $('head').append(`<title>${patch.value}</title>`);
    } else {
      titleEl.text(patch.value);
    }
    return $.html();
  }

  const selector = patch?.selector || fix.selector;
  if (!selector) return $.html();

  const target = $(selector).first();
  if (target.length === 0) return $.html();

  if (patch?.action === 'setAttribute' && patch.attribute) {
    target.attr(patch.attribute, patch.value ?? '');
  } else if (patch?.action === 'setStyle' && patch.property) {
    const prevStyle = target.attr('style') || '';
    const cleaned = prevStyle
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && !s.toLowerCase().startsWith(`${patch.property.toLowerCase()}:`));
    cleaned.push(`${patch.property}: ${patch.value}`);
    target.attr('style', cleaned.join('; '));
  } else if (patch?.action === 'setText') {
    target.text(patch.value ?? '');
  } else if (patch?.action === 'replaceOuterHtml' && patch.value) {
    target.replaceWith(patch.value);
  } else if (fix.fixed_code && fix.fixed_code.trim().startsWith('<')) {
    target.replaceWith(fix.fixed_code);
  }

  return $.html();
}

/**
 * Applies a fix patch directly inside a live Playwright page copy.
 */
export async function applyFixInPage(page, fix) {
  if (!fix) return false;
  const patch = fix.patch || null;
  const selector = patch?.selector || fix.selector || '';

  return page.evaluate(
    ({ patchData, targetSelector, fixedCode }) => {
      if (patchData?.action === 'setTitle') {
        let titleEl = document.querySelector('head > title');
        if (!titleEl) {
          let head = document.querySelector('head');
          if (!head) {
            head = document.createElement('head');
            document.documentElement.prepend(head);
          }
          titleEl = document.createElement('title');
          head.appendChild(titleEl);
        }
        titleEl.textContent = patchData.value || '';
        return true;
      }

      if (!targetSelector) return false;
      const el = document.querySelector(targetSelector);
      if (!el) return false;

      if (patchData?.action === 'setAttribute' && patchData.attribute) {
        el.setAttribute(patchData.attribute, patchData.value ?? '');
        return true;
      }

      if (patchData?.action === 'setStyle' && patchData.property) {
        el.style.setProperty(patchData.property, patchData.value, 'important');
        return true;
      }

      if (patchData?.action === 'setText') {
        el.textContent = patchData.value ?? '';
        return true;
      }

      if (patchData?.action === 'replaceOuterHtml' && patchData.value) {
        el.outerHTML = patchData.value;
        return true;
      }

      if (fixedCode && fixedCode.trim().startsWith('<')) {
        el.outerHTML = fixedCode;
        return true;
      }

      return false;
    },
    {
      patchData: patch,
      targetSelector: selector,
      fixedCode: fix.fixed_code || '',
    },
  );
}
