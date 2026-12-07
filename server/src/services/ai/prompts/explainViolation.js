export function buildExplainViolationPrompt({ violation, context = {} }) {
  return {
    system:
      'You are an expert WCAG 2.2 accessibility engineer. Explain the accessibility barrier concisely in plain language. Return strict JSON with keys "explanation", "affectedUsers", and "blockedFunction".',
    user: [
      `Rule ID: ${violation.rule_id}`,
      `WCAG Criterion: ${violation.wcag_criterion}`,
      `Severity: ${violation.severity}`,
      `Selector: ${violation.selector}`,
      `HTML Snippet: ${violation.html_snippet}`,
      `Page Title: ${context.pageTitle || 'Unknown'}`,
      `Nearest Heading: ${context.nearestHeading || 'None'}`,
      `Surrounding Text: ${context.surroundingText || 'None'}`,
    ].join('\n'),
  };
}
