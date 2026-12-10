import { Link } from 'react-router-dom';

export function AboutUs() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <section className="wa-glass-panel" style={{ padding: 32 }} aria-labelledby="about-heading">
        <p style={{ margin: '0 0 8px', fontSize: '0.8125rem', color: 'var(--wa-accent)', fontWeight: 600 }}>
          About WebAccess
        </p>
        <h1 id="about-heading" style={{ margin: '0 0 12px' }}>
          Verified Accessibility Remediation Before Code Ships
        </h1>
        <p style={{ margin: '0 0 20px', color: 'var(--wa-text-secondary)', maxWidth: '72ch' }}>
          WebAccess combines headless Chromium crawling, automated WCAG 2.2 Level A &amp; AA auditing, keyboard trap and
          focus-visibility testing, deterministic and AI-assisted patch generation, and isolated verification before recommending a single fix.
        </p>

        <div className="wa-grid-3">
          <article className="wa-metric-cell">
            <h2 style={{ margin: '0 0 8px', fontSize: '1.0625rem' }}>1. Same-Origin Crawling</h2>
            <p style={{ margin: 0, color: 'var(--wa-text-secondary)', fontSize: '0.9375rem' }}>
              Respects robots.txt, normalizes URLs, and inspects rendered DOM states with axe-core plus real keyboard Tab and focus checks.
            </p>
          </article>
          <article className="wa-metric-cell">
            <h2 style={{ margin: '0 0 8px', fontSize: '1.0625rem' }}>2. Isolated Verification</h2>
            <p style={{ margin: 0, color: 'var(--wa-text-secondary)', fontSize: '0.9375rem' }}>
              Every generated patch is applied to an isolated copy of the DOM snapshot and re-audited to guarantee the violation is fixed with zero regressions.
            </p>
          </article>
          <article className="wa-metric-cell">
            <h2 style={{ margin: '0 0 8px', fontSize: '1.0625rem' }}>3. Human Review Loop</h2>
            <p style={{ margin: 0, color: 'var(--wa-text-secondary)', fontSize: '0.9375rem' }}>
              Uncertain or manual fixes are routed to the Human Review Queue so teams maintain complete engineering control.
            </p>
          </article>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 24 }}>
          <Link to="/" className="wa-btn-primary">
            Run a scan
          </Link>
          <Link to="/contact" className="wa-btn-secondary">
            Contact Us
          </Link>
        </div>
      </section>
    </div>
  );
}
