function violationKey(v) {
  return `${v.rule_id}::${v.selector || ''}`;
}

/**
 * Compares axe-core violations before and after applying a fix on an isolated page copy.
 * Classifications:
 * - NOT_FIXED: Original target violation is still reported.
 * - REGRESSION: Original violation is gone, but at least one new violation appeared.
 * - FIXED: Original violation is gone and no new violation appeared.
 */
export function compareResults(targetViolation, beforeViolations = [], afterViolations = []) {
  const targetRule = targetViolation.rule_id;
  const targetSelector = targetViolation.selector || '';

  const matchesTarget = (v) => {
    if (v.rule_id !== targetRule) return false;
    if (!targetSelector) return true;
    return v.selector === targetSelector;
  };

  const beforeTargetMatches = beforeViolations.filter(matchesTarget);
  const afterTargetMatches = afterViolations.filter(matchesTarget);

  const beforeSet = new Set(beforeViolations.map(violationKey));
  const newViolations = afterViolations.filter((v) => !beforeSet.has(violationKey(v)));

  let verification_result = 'FIXED';
  if (afterTargetMatches.length > 0) {
    verification_result = 'NOT_FIXED';
  } else if (newViolations.length > 0) {
    verification_result = 'REGRESSION';
  }

  return {
    verification_result,
    recommended: verification_result === 'FIXED',
    beforeTargetCount: beforeTargetMatches.length,
    afterTargetCount: afterTargetMatches.length,
    beforeTotalCount: beforeViolations.length,
    afterTotalCount: afterViolations.length,
    newViolations,
  };
}
