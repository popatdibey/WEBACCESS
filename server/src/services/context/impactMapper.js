const RULE_IMPACT_PROFILES = {
  'image-alt': {
    affected_users: 'Screen-reader users and users with images disabled',
    default_blocked: 'Understanding visual content or product/editorial imagery',
    base_impact: 'HIGH',
    explain: (ctx) =>
      `Image${ctx.imageSrc ? ` (${ctx.imageSrc})` : ''} is missing descriptive alternative text${
        ctx.nearestHeading ? ` under "${ctx.nearestHeading}"` : ''
      }. Screen readers will either skip it or read the raw file path aloud.`,
  },
  'color-contrast': {
    affected_users: 'Users with low vision, color vision deficiency, or bright-glare viewing',
    default_blocked: 'Reading text labels, links, or form instructions',
    base_impact: 'HIGH',
    explain: (ctx) =>
      `Text color contrast falls below the WCAG 2.2 AA threshold (4.5:1 for normal text, 3:1 for large text)${
        ctx.nearestHeading ? ` near "${ctx.nearestHeading}"` : ''
      }.`,
  },
  label: {
    affected_users: 'Screen-reader users, voice-control users, and cognitive-assist users',
    default_blocked: 'Identifying and completing form fields accurately',
    base_impact: 'CRITICAL',
    explain: (ctx) =>
      `Form input lacks an accessible <label>, aria-label, or aria-labelledby${
        ctx.checkoutContext ? ' inside a checkout or payment flow' : ''
      }. Assistive tech cannot announce what value to enter.`,
  },
  'button-name': {
    affected_users: 'Screen-reader and speech-input users',
    default_blocked: 'Activating action buttons (submit, menu, close, or cart controls)',
    base_impact: 'CRITICAL',
    explain: () =>
      'Button element has no discernible accessible text or aria-label, causing screen readers to announce only "button".',
  },
  'link-name': {
    affected_users: 'Screen-reader users navigating by links list',
    default_blocked: 'Understanding link destination before activating navigation',
    base_impact: 'HIGH',
    explain: (ctx) =>
      `Link text is empty or non-descriptive out of context${
        ctx.nearestHeading ? ` in section "${ctx.nearestHeading}"` : ''
      }.`,
  },
  'html-has-lang': {
    affected_users: 'Screen-reader and braille display users',
    default_blocked: 'Applying correct pronunciation rules across the entire page',
    base_impact: 'HIGH',
    explain: () =>
      'The root <html> element is missing a valid lang attribute, preventing assistive software from selecting the right voice profile.',
  },
  'document-title': {
    affected_users: 'Screen-reader users and keyboard multitaskers',
    default_blocked: 'Identifying page purpose when switching tabs or reading page announcements',
    base_impact: 'MODERATE',
    explain: () =>
      'The document is missing a descriptive <title> element in <head>.',
  },
  'keyboard-trap': {
    affected_users: 'Keyboard-only users, switch-device users, and screen-reader users',
    default_blocked: 'Moving focus past the trapped widget to reach the rest of the page',
    base_impact: 'CRITICAL',
    explain: () =>
      'Focus cannot escape this interactive region using Tab navigation, blocking access to subsequent page controls.',
  },
  'keyboard-unreachable': {
    affected_users: 'Keyboard-only and switch-navigation users',
    default_blocked: 'Reaching and triggering interactive page controls without a mouse',
    base_impact: 'HIGH',
    explain: (ctx) =>
      `Interactive element is not reachable in the sequential Tab order${
        ctx.navContext ? ' within navigation' : ''
      }.`,
  },
  'focus-visible-missing': {
    affected_users: 'Sighted keyboard users and users with motor or attention impairments',
    default_blocked: 'Seeing which control currently holds keyboard focus',
    base_impact: 'HIGH',
    explain: () =>
      'Element suppresses or omits a visible focus ring, leaving keyboard users unable to track their position.',
  },
  'select-name': {
    affected_users: 'Screen-reader users and voice-input users',
    default_blocked: 'Identifying dropdown options before choosing a selection',
    base_impact: 'CRITICAL',
    explain: (ctx) =>
      `Select dropdown lacks an accessible label${
        ctx.checkoutContext ? ' inside checkout or shipping controls' : ''
      }.`,
  },
  'html-lang-valid': {
    affected_users: 'Screen-reader and braille translation users',
    default_blocked: 'Selecting valid language pronunciation profiles',
    base_impact: 'HIGH',
    explain: () =>
      'The root <html> lang attribute contains an invalid or unrecognized BCP 47 language code.',
  },
  'frame-title': {
    affected_users: 'Screen-reader users navigating embedded widgets or frames',
    default_blocked: 'Identifying embedded video, map, or form frame purpose',
    base_impact: 'HIGH',
    explain: () =>
      'Embedded <iframe> lacks a non-empty title attribute describing its contents.',
  },
  'aria-required-attr': {
    affected_users: 'Screen-reader and assistive technology users',
    default_blocked: 'Reading widget state and required ARIA properties',
    base_impact: 'CRITICAL',
    explain: () =>
      'Custom ARIA role is missing required state/property attributes (e.g., aria-checked or aria-expanded).',
  },
  'aria-roles': {
    affected_users: 'Screen-reader users',
    default_blocked: 'Recognizing custom widget interaction semantics',
    base_impact: 'HIGH',
    explain: () => 'Element specifies a non-standard or invalid WAI-ARIA role attribute.',
  },
  'aria-valid-attr': {
    affected_users: 'Screen-reader users',
    default_blocked: 'Interpreting assistive technology attributes accurately',
    base_impact: 'HIGH',
    explain: () => 'Element uses a misspelled or invalid aria-* attribute.',
  },
  'heading-order': {
    affected_users: 'Screen-reader users navigating by heading outline',
    default_blocked: 'Understanding document hierarchy and jumping between sections',
    base_impact: 'MODERATE',
    explain: () =>
      'Heading levels skip ranks (e.g., h1 directly to h3), disrupting page outline navigation.',
  },
  'landmark-one-main': {
    affected_users: 'Screen-reader and keyboard landmark navigation users',
    default_blocked: 'Jumping directly to the primary page content region',
    base_impact: 'MODERATE',
    explain: () =>
      'Document is missing a primary <main> landmark or role="main" region.',
  },
  region: {
    affected_users: 'Screen-reader users',
    default_blocked: 'Navigating structured page landmarks reliably',
    base_impact: 'LOW',
    explain: () =>
      'Page content sits outside semantic landmark regions (<header>, <nav>, <main>, <footer>).',
  },
};

const IMPACT_ORDER = {
  CRITICAL: 4,
  HIGH: 3,
  MODERATE: 2,
  LOW: 1,
};

export function mapRuleImpact(violation, context = {}) {
  const profile = RULE_IMPACT_PROFILES[violation.rule_id];
  const severityToImpact = {
    critical: 'CRITICAL',
    serious: 'HIGH',
    moderate: 'MODERATE',
    minor: 'LOW',
  };

  let blockedFunction = profile?.default_blocked || 'Interacting reliably with this page component';
  if (context.checkoutContext) {
    blockedFunction = 'Completing checkout or payment action';
  } else if (
    context.formContext &&
    (violation.rule_id === 'label' ||
      violation.rule_id === 'select-name' ||
      violation.rule_id === 'button-name')
  ) {
    blockedFunction = 'Submitting form input';
  } else if (
    context.navContext &&
    (violation.rule_id === 'link-name' || violation.rule_id === 'keyboard-unreachable')
  ) {
    blockedFunction = 'Navigating site sections';
  }

  let impactLevel = profile?.base_impact || severityToImpact[violation.severity] || 'MODERATE';
  if (
    context.checkoutContext &&
    (violation.rule_id === 'label' ||
      violation.rule_id === 'select-name' ||
      violation.rule_id === 'button-name' ||
      violation.rule_id === 'keyboard-trap')
  ) {
    impactLevel = 'CRITICAL';
  }

  const explanation = profile
    ? profile.explain(context)
    : violation.help || violation.description || `WCAG ${violation.wcag_criterion} violation on ${violation.selector}`;

  return {
    explanation,
    affected_users: profile?.affected_users || 'Users relying on assistive technologies or keyboard navigation',
    blocked_function: blockedFunction,
    impact_level: impactLevel,
  };
}

export function prioritizeViolations(violations = []) {
  return [...violations].sort((a, b) => {
    const diff = (IMPACT_ORDER[b.impact_level] || 0) - (IMPACT_ORDER[a.impact_level] || 0);
    if (diff !== 0) return diff;
    return (a.wcag_criterion || '').localeCompare(b.wcag_criterion || '');
  });
}

export function summarizeImpact(violations = []) {
  const byImpactLevel = { CRITICAL: 0, HIGH: 0, MODERATE: 0, LOW: 0 };
  const affectedGroupsMap = new Map();
  const blockedFunctionsMap = new Map();

  for (const v of violations) {
    const level = byImpactLevel[v.impact_level] !== undefined ? v.impact_level : 'MODERATE';
    byImpactLevel[level] += 1;

    if (v.affected_users) {
      affectedGroupsMap.set(v.affected_users, (affectedGroupsMap.get(v.affected_users) || 0) + 1);
    }
    if (v.blocked_function) {
      blockedFunctionsMap.set(
        v.blocked_function,
        (blockedFunctionsMap.get(v.blocked_function) || 0) + 1,
      );
    }
  }

  return {
    totalViolations: violations.length,
    byImpactLevel,
    topAffectedUsers: Array.from(affectedGroupsMap.entries())
      .map(([group, count]) => ({ group, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    topBlockedFunctions: Array.from(blockedFunctionsMap.entries())
      .map(([workflow, count]) => ({ workflow, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
  };
}
