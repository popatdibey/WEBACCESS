import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <section className="wa-glass-panel" style={{ padding: 32 }}>
      <h1 style={{ marginTop: 0 }}>Page Not Found</h1>
      <p style={{ color: 'var(--wa-text-secondary)' }}>
        The requested WebAccess route does not exist.
      </p>
      <Link to="/" className="wa-btn-primary">
        Return to overview
      </Link>
    </section>
  );
}
