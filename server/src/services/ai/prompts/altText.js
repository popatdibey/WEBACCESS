export function buildAltTextPrompt({ violation, context = {}, retryFeedback = '' }) {
  const retryLine = retryFeedback
    ? `\nIMPORTANT: Your previous suggestion was rejected because: ${retryFeedback}. Provide specific, concrete alt text describing the image subject and purpose in context.`
    : '';

  return {
    system:
      'You are an accessibility specialist writing WCAG 1.1.1 alternative text for images. Write concise, descriptive alt text under 120 characters. Never use generic words alone ("image", "photo", "picture", "person") or filenames, and do not start with "Image of" or "Photo of". If the image is purely decorative, set isDecorative=true and altText="". Return strict JSON with keys: "altText" (string), "isDecorative" (boolean), "reasoning" (string).',
    user: [
      `Page Title: ${context.pageTitle || 'Unknown'}`,
      `Nearest Heading: ${context.nearestHeading || 'None'}`,
      `Parent/Surrounding Text: ${context.surroundingText || context.parentText || 'None'}`,
      `Image src: ${context.imageSrc || 'Unknown'}`,
      `Original HTML: ${violation.html_snippet || '<img />'}`,
      retryLine,
    ]
      .filter(Boolean)
      .join('\n'),
  };
}
