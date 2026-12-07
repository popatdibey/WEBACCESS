import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';

const VERIFICATION_COLORS = {
  FIXED: '#22c55e',
  NOT_FIXED: '#f59e0b',
  REGRESSION: '#f87171',
  PENDING: '#94a3b8',
};

export function Charts({ violations = [] }) {
  const byRuleMap = new Map();
  const verCounts = { FIXED: 0, NOT_FIXED: 0, REGRESSION: 0, PENDING: 0 };

  for (const v of violations) {
    const key = v.wcag_criterion || v.rule_id || 'Other';
    byRuleMap.set(key, (byRuleMap.get(key) || 0) + 1);
    if (v.fix) {
      const outcome = v.fix.verification_result || 'PENDING';
      verCounts[outcome] = (verCounts[outcome] || 0) + 1;
    }
  }

  const wcagData = Array.from(byRuleMap.entries())
    .map(([criterion, count]) => ({ criterion, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const verificationData = [
    { name: 'Fixed', key: 'FIXED', count: verCounts.FIXED },
    { name: 'Not fixed', key: 'NOT_FIXED', count: verCounts.NOT_FIXED },
    { name: 'Regression', key: 'REGRESSION', count: verCounts.REGRESSION },
    { name: 'Pending / Review', key: 'PENDING', count: verCounts.PENDING },
  ];

  return (
    <section className="wa-grid-2" aria-label="Accessibility analytics charts">
      <div className="wa-glass-panel" style={{ padding: 24 }}>
        <h2 style={{ margin: '0 0 16px', fontSize: '1.125rem' }}>Violations by WCAG Criterion</h2>
        {wcagData.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--wa-text-secondary)' }}>No WCAG violations recorded yet.</p>
        ) : (
          <>
            <div style={{ width: '100%', height: 240 }} aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={wcagData} accessibilityLayer={false} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" />
                  <XAxis dataKey="criterion" stroke="#cbd5e1" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#cbd5e1" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: '#0f1026',
                      border: '1px solid rgba(148, 163, 184, 0.3)',
                      borderRadius: 8,
                      color: '#f8fafc',
                    }}
                  />
                  <Bar dataKey="count" name="Violations" fill="#2dd4bf" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <details style={{ marginTop: 12 }}>
              <summary style={{ cursor: 'pointer', color: 'var(--wa-text-secondary)', fontSize: '0.875rem' }}>
                Accessible data table: WCAG criterion breakdown
              </summary>
              <table className="wa-table" style={{ marginTop: 8 }}>
                <thead>
                  <tr>
                    <th scope="col">WCAG Criterion</th>
                    <th scope="col">Count</th>
                  </tr>
                </thead>
                <tbody>
                  {wcagData.map((row) => (
                    <tr key={row.criterion}>
                      <td className="tabular-nums">{row.criterion}</td>
                      <td className="tabular-nums">{row.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </div>

      <div className="wa-glass-panel" style={{ padding: 24 }}>
        <h2 style={{ margin: '0 0 16px', fontSize: '1.125rem' }}>Fix Verification Outcomes</h2>
        {violations.every((v) => !v.fix) ? (
          <p style={{ margin: 0, color: 'var(--wa-text-secondary)' }}>No generated patches to verify yet.</p>
        ) : (
          <>
            <div style={{ width: '100%', height: 240 }} aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={verificationData} accessibilityLayer={false} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" />
                  <XAxis dataKey="name" stroke="#cbd5e1" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#cbd5e1" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: '#0f1026',
                      border: '1px solid rgba(148, 163, 184, 0.3)',
                      borderRadius: 8,
                      color: '#f8fafc',
                    }}
                  />
                  <Bar dataKey="count" name="Fixes" radius={[6, 6, 0, 0]}>
                    {verificationData.map((entry) => (
                      <Cell key={entry.key} fill={VERIFICATION_COLORS[entry.key]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <details style={{ marginTop: 12 }}>
              <summary style={{ cursor: 'pointer', color: 'var(--wa-text-secondary)', fontSize: '0.875rem' }}>
                Accessible data table: Fix verification counts
              </summary>
              <table className="wa-table" style={{ marginTop: 8 }}>
                <thead>
                  <tr>
                    <th scope="col">Verification Status</th>
                    <th scope="col">Fixes</th>
                  </tr>
                </thead>
                <tbody>
                  {verificationData.map((row) => (
                    <tr key={row.key}>
                      <td>{row.name}</td>
                      <td className="tabular-nums">{row.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </div>
    </section>
  );
}
