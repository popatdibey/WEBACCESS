export function TextAlternative({ nodes = [], selectedNodeId = null, onSelectNode }) {
  const criteriaNodes = nodes.filter(
    (n) => n.level !== 'Root' && n.level !== 'Principle' && n.highlighted,
  );

  return (
    <section
      aria-label="Accessible table view of WCAG 2.2 criteria"
      style={{
        padding: 24,
        borderRadius: 16,
        background: 'rgba(255, 255, 255, 0.36)',
        border: '1px solid rgba(15, 23, 42, 0.14)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: '1.125rem' }}>
          WCAG 2.2 Criteria Index ({criteriaNodes.length})
        </h2>
        <span style={{ fontSize: '0.875rem', color: 'var(--wa-text-secondary)' }}>
          Full keyboard-accessible equivalent of the 3D WCAG background
        </span>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="wa-table">
          <thead>
            <tr>
              <th scope="col">Criterion</th>
              <th scope="col">Title</th>
              <th scope="col">Principle</th>
              <th scope="col">Level</th>
              <th scope="col">Violations</th>
              <th scope="col">Impact Summary</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {criteriaNodes.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ color: 'var(--wa-text-secondary)' }}>
                  No WCAG criteria match the active filter.
                </td>
              </tr>
            ) : (
              criteriaNodes.map((node) => {
                const isSelected = selectedNodeId === node.id;
                return (
                  <tr
                    key={node.id}
                    style={
                      isSelected
                        ? { background: 'rgba(29, 78, 216, 0.08)' }
                        : undefined
                    }
                  >
                    <td className="tabular-nums" style={{ fontWeight: 600 }}>{node.id}</td>
                    <td>{node.title}</td>
                    <td style={{ textTransform: 'capitalize' }}>{node.principle}</td>
                    <td className="tabular-nums">{node.level}</td>
                    <td
                      className="tabular-nums"
                      style={{
                        fontWeight: 700,
                        color: node.violationCount > 0 ? 'var(--wa-danger)' : 'var(--wa-success)',
                      }}
                    >
                      {node.violationCount || 0}
                    </td>
                    <td style={{ color: 'var(--wa-text-secondary)', maxWidth: 360 }}>
                      {node.impact}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="wa-btn-secondary"
                        style={{ minHeight: 36, padding: '4px 12px', fontSize: '0.8125rem' }}
                        onClick={() => onSelectNode && onSelectNode(node)}
                        aria-pressed={isSelected}
                      >
                        {isSelected ? 'Selected' : 'Inspect'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
