export function buildLinkTextPrompt({ violation, context = {}, retryFeedback = '' }) {
  const retryLine = retryFeedback
    ? `\nIMPORTANT: Your previous suggestion was rejected because: ${retryFeedback}. Write specific destination-oriented link text.`
    : '';

  return {
    system:
      'You are an accessibility specialist fixing vague link text for WCAG 2.4.4 (Link Purpose in Context). Replace generic phrases like "Click here", "Read more", or "Learn more" with clear 2-6 word destination text derived from the href and surrounding heading/context. Return strict JSON with keys: "linkText" (string), "reasoning" (string).',
    user: [
      `Page Title: ${context.pageTitle || 'Unknown'}`,
      `Nearest Heading: ${context.nearestHeading || 'None'}`,
      `Surrounding Text: ${context.surroundingText || context.parentText || 'None'}`,
      `Original HTML: ${violation.html_snippet || '<a href="#">Click here</a>'}`,
      retryLine,
    ]
      .filter(Boolean)
      .join('\n'),
  };
}
