import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { fixApi } from '../api/fixApi.js';
import { VerificationStatus } from './VerificationStatus.jsx';
import { ConfidenceMeter } from './ConfidenceMeter.jsx';
import { DiffViewer } from './DiffViewer.jsx';

export function FixCard({ fix: initialFix, canReverify = true, onUpdated }) {
  const [fix, setFix] = useState(initialFix);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  if (!fix) return null;

  const handleReverify = async () => {
    setVerifyError('');
    setVerifying(true);
    try {
      const res = await fixApi.verifyFix(fix.id);
      if (res?.fix) {
        setFix(res.fix);
        if (onUpdated) onUpdated(res.fix, res.verification);
      }
    } catch (err) {
      setVerifyError(err?.response?.data?.error || 'Could not re-verify fix against snapshot.');
    } finally {
      setVerifying(false);
    }
  };

  const canRunVerify = canReverify && fix.fix_type !== 'manual' && Boolean(fix.patch);

  return (
    <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--wa-border)', display: 'grid', gap: 14 }}>
      <div className="wa-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <VerificationStatus result={fix.verification_result} />
          <span style={{ color: 'var(--wa-text-muted)', fontSize: '0.8125rem' }}>
            Source: {fix.fix_type === 'rule' ? 'Deterministic rule' : fix.fix_type === 'llm' ? 'AI semantic patch' : 'Manual guidance'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <ConfidenceMeter
            confidence={fix.confidence}
            verificationResult={fix.verification_result}
            status={fix.status}
          />
          {canRunVerify && (
            <button
              type="button"
              className="wa-btn-secondary"
              onClick={handleReverify}
              disabled={verifying}
              style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.8125rem' }}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>{verifying ? 'Verifying...' : 'Re-verify fix'}</span>
            </button>
          )}
        </div>
      </div>

      {fix.explanation && (
        <p style={{ margin: 0, fontSize: '0.9375rem', color: 'var(--wa-text-secondary)' }}>
          {fix.explanation}
        </p>
      )}

      {verifyError && (
        <p role="alert" style={{ margin: 0, fontSize: '0.875rem', color: 'var(--wa-danger)' }}>
          {verifyError}
        </p>
      )}

      {fix.fix_type === 'manual' ? (
        <div
          style={{
            padding: 14,
            borderRadius: 8,
            border: '1px solid var(--wa-border)',
            background: 'var(--wa-surface-muted)',
            fontSize: '0.875rem',
            color: 'var(--wa-text-primary)',
          }}
        >
          <strong>Manual remediation guidance:</strong> {fix.fixed_code || fix.explanation}
        </div>
      ) : (
        <DiffViewer
          diff={fix.diff}
          originalCode={fix.original_code}
          fixedCode={fix.fixed_code}
        />
      )}
    </div>
  );
}
