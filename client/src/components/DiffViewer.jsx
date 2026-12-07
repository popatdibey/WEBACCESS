import { useState } from 'react';

export function DiffViewer({ diff = '', originalCode = '', fixedCode = '' }) {
  const [viewMode, setViewMode] = useState(diff ? 'diff' : 'compare');

  const lines = (diff || '').split('\n');
  const hasDiff = Boolean(diff && diff.trim());

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div className="wa-toolbar">
        <span style={{ fontSize: '0.8125rem', color: 'var(--wa-text-secondary)', fontWeight: 600 }}>
          Source Patch Preview
        </span>
        <div className="wa-segmented" role="group" aria-label="Patch preview mode">
          {hasDiff && (
            <button
              type="button"
              className="wa-segment-btn"
              aria-pressed={viewMode === 'diff'}
              onClick={() => setViewMode('diff')}
            >
              Unified Diff
            </button>
          )}
          <button
            type="button"
            className="wa-segment-btn"
            aria-pressed={viewMode === 'compare'}
            onClick={() => setViewMode('compare')}
          >
            Before &amp; After
          </button>
        </div>
      </div>

      {viewMode === 'diff' && hasDiff ? (
        <pre className="wa-diff-box" tabIndex={0} role="region" aria-label="Unified code diff">
          <code>
            {lines.map((line, index) => {
              const isHeader = line.startsWith('---') || line.startsWith('+++') || line.startsWith('@@');
              const isAdd = !isHeader && line.startsWith('+');
              const isRemove = !isHeader && line.startsWith('-');
              const lineClass = isAdd
                ? 'wa-diff-line wa-diff-add'
                : isRemove
                  ? 'wa-diff-line wa-diff-remove'
                  : 'wa-diff-line wa-diff-meta';

              return (
                <span key={index} className={lineClass}>
                  {line}
                </span>
              );
            })}
          </code>
        </pre>
      ) : (
        <div className="wa-grid-2" style={{ gap: 12 }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#fca5a5', marginBottom: 4, fontWeight: 600 }}>
              Before (Original HTML)
            </div>
            <pre className="wa-diff-box" tabIndex={0} role="region" aria-label="Original HTML snippet">
              <code>{originalCode || 'Unavailable'}</code>
            </pre>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#86efac', marginBottom: 4, fontWeight: 600 }}>
              After (Suggested Fix)
            </div>
            <pre className="wa-diff-box" tabIndex={0} role="region" aria-label="Suggested fixed HTML snippet">
              <code>{fixedCode || 'Manual guidance only'}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
