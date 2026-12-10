import { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { reviewApi } from '../api/reviewApi.js';

export function ReviewActions({ item, onDecisionComplete }) {
  const [editing, setEditing] = useState(false);
  const [editedCode, setEditedCode] = useState(item.fixed_code || item.original_code || '');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleAction = async (decision) => {
    setError('');
    if (decision === 'edit' && !editedCode.trim()) {
      setError('Provide updated HTML code before submitting an edit.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        decision,
        note: note.trim(),
        ...(decision === 'edit' ? { editedCode: editedCode.trim(), reverify: true } : {}),
      };
      const result = await reviewApi.submitDecision(item.id, payload);
      setEditing(false);
      if (onDecisionComplete) {
        onDecisionComplete(item.id, result);
      }
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to record review decision.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 12, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--wa-border)' }}>
      <div>
        <label
          htmlFor={`review-note-${item.id}`}
          style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--wa-text-secondary)', marginBottom: 6 }}
        >
          Reviewer Note (optional)
        </label>
        <input
          id={`review-note-${item.id}`}
          type="text"
          className="wa-input"
          style={{ minHeight: 42, fontSize: '0.875rem' }}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Document why this fix was accepted, edited, or rejected..."
          disabled={submitting}
        />
      </div>

      {editing && (
        <div>
          <label
            htmlFor={`review-edit-${item.id}`}
            style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--wa-text-secondary)', marginBottom: 6 }}
          >
            Edited HTML Replacement (automatically re-verified on isolated page copy)
          </label>
          <textarea
            id={`review-edit-${item.id}`}
            className="wa-textarea"
            value={editedCode}
            onChange={(e) => setEditedCode(e.target.value)}
            disabled={submitting}
          />
        </div>
      )}

      {error && (
        <p role="alert" style={{ margin: 0, fontSize: '0.875rem', color: 'var(--wa-danger)' }}>
          {error}
        </p>
      )}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="wa-btn-primary"
          disabled={submitting}
          onClick={() => handleAction('accept')}
        >
          <Check size={16} aria-hidden="true" />
          <span>{submitting ? 'Saving...' : 'Accept fix'}</span>
        </button>

        {!editing ? (
          <button
            type="button"
            className="wa-btn-secondary"
            disabled={submitting}
            onClick={() => setEditing(true)}
          >
            <Pencil size={16} aria-hidden="true" />
            <span>Edit &amp; re-verify</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              className="wa-btn-secondary"
              disabled={submitting}
              onClick={() => handleAction('edit')}
              style={{ borderColor: 'var(--wa-border-strong)', color: 'var(--wa-accent)' }}
            >
              <Check size={16} aria-hidden="true" />
              <span>{submitting ? 'Re-verifying...' : 'Save edit & verify'}</span>
            </button>
            <button
              type="button"
              className="wa-btn-secondary"
              disabled={submitting}
              onClick={() => {
                setEditing(false);
                setError('');
              }}
            >
              Cancel edit
            </button>
          </>
        )}

        <button
          type="button"
          className="wa-btn-secondary"
          disabled={submitting}
          onClick={() => handleAction('reject')}
          style={{ color: 'var(--wa-danger)' }}
        >
          <X size={16} aria-hidden="true" />
          <span>Reject</span>
        </button>
      </div>
    </div>
  );
}
