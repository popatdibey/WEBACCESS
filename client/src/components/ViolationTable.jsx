import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { SeverityBadge } from './SeverityBadge.jsx';
import { VerificationStatus } from './VerificationStatus.jsx';
import { ConfidenceMeter } from './ConfidenceMeter.jsx';
import { FixCard } from './FixCard.jsx';
import { formatPathname, truncateMiddle } from '../utils/formatters.js';

export function ViolationTable({ violations = [], onFixUpdated }) {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [expandedId, setExpandedId] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return violations.filter((v) => {
      if (severityFilter !== 'all' && v.severity !== severityFilter) {
        return false;
      }
      if (verificationFilter !== 'all') {
        const res = v.fix?.verification_result || 'NONE';
        if (verificationFilter === 'NONE') {
          if (v.fix) return false;
        } else if (res !== verificationFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        (v.rule_id || '').toLowerCase().includes(q) ||
        (v.wcag_criterion || '').toLowerCase().includes(q) ||
        (v.selector || '').toLowerCase().includes(q) ||
        (v.explanation || '').toLowerCase().includes(q) ||
        (v.blocked_function || '').toLowerCase().includes(q) ||
        (v.page_url || '').toLowerCase().includes(q)
      );
    });
  }, [violations, search, severityFilter, verificationFilter]);

  const verificationTabs = [
    { key: 'all', label: `All (${violations.length})` },
    {
      key: 'FIXED',
      label: `Fixed (${violations.filter((v) => v.fix?.verification_result === 'FIXED').length})`,
    },
    {
      key: 'NOT_FIXED',
      label: `Not fixed (${violations.filter((v) => v.fix?.verification_result === 'NOT_FIXED').length})`,
    },
    {
      key: 'REGRESSION',
      label: `Regression (${violations.filter((v) => v.fix?.verification_result === 'REGRESSION').length})`,
    },
    {
      key: 'PENDING',
      label: `Pending (${violations.filter((v) => v.fix?.verification_result === 'PENDING').length})`,
    },
  ];

  return (
    <section className="wa-glass-panel" style={{ padding: 24 }} aria-labelledby="violations-table-heading">
      <div className="wa-toolbar" style={{ marginBottom: 16 }}>
        <h2 id="violations-table-heading" style={{ margin: 0, fontSize: '1.25rem' }}>
          Violations &amp; Verified Patches
        </h2>

        <div className="wa-segmented" role="group" aria-label="Filter by verification status">
          {verificationTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className="wa-segment-btn"
              aria-pressed={verificationFilter === tab.key}
              onClick={() => setVerificationFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="wa-toolbar" style={{ marginBottom: 16 }}>
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 420 }}>
          <label htmlFor="violation-search-input" className="wa-sr-only">
            Search violations
          </label>
          <Search
            size={16}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--wa-text-muted)',
              pointerEvents: 'none',
            }}
          />
          <input
            id="violation-search-input"
            type="search"
            className="wa-input"
            style={{ minHeight: 44, paddingLeft: 40, fontSize: '0.9375rem' }}
            placeholder="Filter by rule, WCAG criterion, selector, or page..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label htmlFor="severity-select" style={{ fontSize: '0.875rem', color: 'var(--wa-text-secondary)' }}>
            Severity
          </label>
          <select
            id="severity-select"
            className="wa-select"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
          >
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="serious">Serious</option>
            <option value="moderate">Moderate</option>
            <option value="minor">Minor</option>
          </select>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="wa-table">
          <thead>
            <tr>
              <th scope="col">Rule &amp; Context</th>
              <th scope="col">WCAG</th>
              <th scope="col">Severity</th>
              <th scope="col">Verification</th>
              <th scope="col">Confidence</th>
              <th scope="col">Page</th>
              <th scope="col">Patch</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ color: 'var(--wa-text-secondary)', padding: '24px 14px' }}>
                  No violations match the selected filters.
                </td>
              </tr>
            ) : (
              filtered.map((v) => {
                const isOpen = expandedId === v.id;
                return (
                  <Fragment key={v.id}>
                    <tr>
                      <td style={{ minWidth: 240 }}>
                        <strong style={{ display: 'block', color: 'var(--wa-text-primary)' }}>
                          {v.rule_id}
                        </strong>
                        <span style={{ fontSize: '0.8125rem', color: 'var(--wa-text-secondary)', display: 'block', marginTop: 2 }}>
                          {v.explanation}
                        </span>
                        <span className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--wa-text-muted)', display: 'block', marginTop: 4 }}>
                          {truncateMiddle(v.selector, 44)}
                        </span>
                      </td>
                      <td className="tabular-nums">{v.wcag_criterion}</td>
                      <td>
                        <SeverityBadge severity={v.severity} />
                      </td>
                      <td>
                        {v.fix ? (
                          <VerificationStatus result={v.fix.verification_result} />
                        ) : (
                          <span style={{ color: 'var(--wa-text-muted)', fontSize: '0.875rem' }}>
                            Manual audit
                          </span>
                        )}
                      </td>
                      <td>
                        {v.fix ? (
                          <ConfidenceMeter
                            confidence={v.fix.confidence}
                            verificationResult={v.fix.verification_result}
                            status={v.fix.status}
                          />
                        ) : (
                          <span style={{ color: 'var(--wa-text-muted)' }}>—</span>
                        )}
                      </td>
                      <td>
                        <Link to={`/pages/${v.page_id}`} className="wa-nav-link" style={{ minHeight: 36 }}>
                          {truncateMiddle(formatPathname(v.page_url || ''), 22) || 'Inspect'}
                        </Link>
                      </td>
                      <td>
                        {v.fix ? (
                          <button
                            type="button"
                            className="wa-btn-secondary"
                            aria-expanded={isOpen}
                            onClick={() => setExpandedId(isOpen ? null : v.id)}
                            style={{ minHeight: 36, padding: '4px 12px', fontSize: '0.8125rem' }}
                          >
                            {isOpen ? (
                              <ChevronDown size={15} aria-hidden="true" />
                            ) : (
                              <ChevronRight size={15} aria-hidden="true" />
                            )}
                            <span>{isOpen ? 'Hide' : 'Inspect'}</span>
                          </button>
                        ) : (
                          <span style={{ color: 'var(--wa-text-muted)', fontSize: '0.8125rem' }}>—</span>
                        )}
                      </td>
                    </tr>
                    {isOpen && v.fix && (
                      <tr>
                        <td colSpan={7} style={{ background: 'var(--wa-surface-muted)', padding: '12px 18px 20px' }}>
                          <div style={{ fontSize: '0.875rem', color: 'var(--wa-text-secondary)', marginBottom: 6 }}>
                            Affected users: <strong style={{ color: 'var(--wa-text-primary)' }}>{v.affected_users}</strong>
                            {' · '}
                            Blocked workflow: <strong style={{ color: 'var(--wa-text-primary)' }}>{v.blocked_function}</strong>
                          </div>
                          <FixCard fix={v.fix} onUpdated={onFixUpdated} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
