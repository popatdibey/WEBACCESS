import { Link } from 'react-router-dom';
import { X } from 'lucide-react';

export function NodeInfoCard({ node, scanId, onClose }) {
  if (!node) return null;

  const hasViolations = (node.violationCount || 0) > 0;

  return (
    <aside
      aria-label={`Selected WCAG node ${node.id}`}
      style={{
        padding: 20,
        borderRadius: 12,
        background: 'rgba(9, 10, 26, 0.94)',
        border: '1px solid var(--wa-border-strong)',
        display: 'grid',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <div style={{ fontSize: '0.8125rem', color: 'var(--wa-accent)', fontWeight: 600 }}>
            {node.principle === 'root' ? 'WCAG 2.2 Specification' : `${node.principle} · Level ${node.level}`}
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.125rem' }}>
            {node.id} · {node.title}
          </h2>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close node details"
            className="wa-btn-secondary"
            style={{ minHeight: 38, minWidth: 38, padding: '6px 10px' }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <p style={{ margin: 0, fontSize: '0.9375rem', color: 'var(--wa-text-secondary)' }}>
        {node.impact}
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', fontSize: '0.875rem' }}>
        <span>
          Active scan violations:{' '}
          <strong
            className="tabular-nums"
            style={{ color: hasViolations ? 'var(--wa-danger)' : 'var(--wa-success)' }}
          >
            {node.violationCount || 0}
          </strong>
        </span>

        {node.rules && node.rules.length > 0 && (
          <>
            <span aria-hidden="true" style={{ color: 'var(--wa-text-muted)' }}>·</span>
            <span style={{ color: 'var(--wa-text-muted)' }}>
              Rules: <span className="tabular-nums">{node.rules.join(', ')}</span>
            </span>
          </>
        )}
      </div>

      {scanId && (
        <div style={{ marginTop: 4 }}>
          <Link
            to={`/dashboard/${scanId}`}
            className="wa-btn-secondary"
            style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.875rem' }}
          >
            Inspect violations in dashboard
          </Link>
        </div>
      )}
    </aside>
  );
}
