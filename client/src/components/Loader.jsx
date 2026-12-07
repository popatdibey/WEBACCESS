export function Loader({ label = 'Loading WebAccess data...' }) {
  return (
    <div role="status" aria-live="polite" style={{ padding: '24px 0', color: 'var(--wa-text-secondary)' }}>
      {label}
    </div>
  );
}
