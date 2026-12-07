export function ImpactPanel({ impactSummary, violations = [] }) {
  const derived = impactSummary || buildFallbackSummary(violations);

  if (!derived || derived.totalViolations === 0) {
    return (
      <section className="wa-glass-panel" style={{ padding: 24 }} aria-labelledby="impact-panel-heading">
        <h2 id="impact-panel-heading" style={{ marginTop: 0, fontSize: '1.125rem' }}>
          Real-World User Impact
        </h2>
        <p style={{ margin: 0, color: 'var(--wa-text-secondary)' }}>
          No impacted workflows detected across crawled pages.
        </p>
      </section>
    );
  }

  return (
    <section className="wa-glass-panel" style={{ padding: 24 }} aria-labelledby="impact-panel-heading">
      <div className="wa-toolbar" style={{ marginBottom: 16 }}>
        <h2 id="impact-panel-heading" style={{ margin: 0, fontSize: '1.125rem' }}>
          Real-World User Impact
        </h2>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.875rem', color: 'var(--wa-text-secondary)' }}>
          <span>
            Critical: <strong className="tabular-nums" style={{ color: '#fca5a5' }}>{derived.byImpactLevel.CRITICAL || 0}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            High: <strong className="tabular-nums" style={{ color: '#fdba74' }}>{derived.byImpactLevel.HIGH || 0}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Moderate: <strong className="tabular-nums" style={{ color: '#fde047' }}>{derived.byImpactLevel.MODERATE || 0}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Low: <strong className="tabular-nums">{derived.byImpactLevel.LOW || 0}</strong>
          </span>
        </div>
      </div>

      <div className="wa-grid-2">
        <div>
          <h3 style={{ margin: '0 0 10px', fontSize: '0.9375rem', color: 'var(--wa-text-secondary)' }}>
            Affected User Groups
          </h3>
          {derived.topAffectedUsers.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--wa-text-muted)', fontSize: '0.875rem' }}>No group data recorded.</p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8, color: 'var(--wa-text-primary)', fontSize: '0.9375rem' }}>
              {derived.topAffectedUsers.map((entry) => (
                <li key={entry.group}>
                  <span>{entry.group}</span>{' '}
                  <span className="tabular-nums" style={{ color: 'var(--wa-text-muted)', fontSize: '0.8125rem' }}>
                    ({entry.count} {entry.count === 1 ? 'issue' : 'issues'})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 style={{ margin: '0 0 10px', fontSize: '0.9375rem', color: 'var(--wa-text-secondary)' }}>
            Blocked User Workflows
          </h3>
          {derived.topBlockedFunctions.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--wa-text-muted)', fontSize: '0.875rem' }}>No workflow barriers recorded.</p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8, color: 'var(--wa-text-primary)', fontSize: '0.9375rem' }}>
              {derived.topBlockedFunctions.map((entry) => (
                <li key={entry.workflow}>
                  <span>{entry.workflow}</span>{' '}
                  <span className="tabular-nums" style={{ color: 'var(--wa-text-muted)', fontSize: '0.8125rem' }}>
                    ({entry.count} {entry.count === 1 ? 'issue' : 'issues'})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function buildFallbackSummary(violations) {
  const byImpactLevel = { CRITICAL: 0, HIGH: 0, MODERATE: 0, LOW: 0 };
  const usersMap = new Map();
  const flowsMap = new Map();

  for (const v of violations) {
    const lvl = byImpactLevel[v.impact_level] !== undefined ? v.impact_level : 'MODERATE';
    byImpactLevel[lvl] += 1;
    if (v.affected_users) usersMap.set(v.affected_users, (usersMap.get(v.affected_users) || 0) + 1);
    if (v.blocked_function) flowsMap.set(v.blocked_function, (flowsMap.get(v.blocked_function) || 0) + 1);
  }

  return {
    totalViolations: violations.length,
    byImpactLevel,
    topAffectedUsers: Array.from(usersMap.entries())
      .map(([group, count]) => ({ group, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    topBlockedFunctions: Array.from(flowsMap.entries())
      .map(([workflow, count]) => ({ workflow, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
  };
}
