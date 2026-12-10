import { useState } from 'react';
import { Link } from 'react-router-dom';

export function ContactUs() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please enter your name, email address, and message.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <section className="wa-glass-panel" style={{ padding: 32, maxWidth: 760, margin: '0 auto' }} aria-labelledby="contact-heading">
      <p style={{ margin: '0 0 8px', fontSize: '0.8125rem', color: 'var(--wa-accent)', fontWeight: 600 }}>
        Contact WebAccess
      </p>
      <h1 id="contact-heading" style={{ margin: '0 0 10px' }}>
        Accessibility Support &amp; Inquiries
      </h1>
      <p style={{ margin: '0 0 24px', color: 'var(--wa-text-secondary)' }}>
        Reach out about WCAG 2.2 audit rules, remediation review workflows, or PDF compliance reporting.
      </p>

      {submitted ? (
        <div role="status" className="wa-metric-cell" style={{ borderColor: 'var(--wa-border-strong)' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.125rem', color: 'var(--wa-success)' }}>
            Message prepared
          </h2>
          <p style={{ margin: '0 0 16px', color: 'var(--wa-text-secondary)' }}>
            Thank you, {name}. Your accessibility inquiry for {email} has been recorded for review.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="wa-btn-secondary"
              onClick={() => {
                setSubmitted(false);
                setName('');
                setEmail('');
                setMessage('');
              }}
            >
              Send another note
            </button>
            <Link to="/" className="wa-btn-primary">
              Back to overview
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: 16 }}>
          <div>
            <label htmlFor="contact-name" style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>
              Full Name
            </label>
            <input
              id="contact-name"
              type="text"
              className="wa-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              required
            />
          </div>

          <div>
            <label htmlFor="contact-email" style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>
              Email Address
            </label>
            <input
              id="contact-email"
              type="email"
              className="wa-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="team@example.org"
              required
            />
          </div>

          <div>
            <label htmlFor="contact-message" style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>
              How can we help?
            </label>
            <textarea
              id="contact-message"
              className="wa-textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe the page, WCAG criterion, or remediation workflow you are evaluating..."
              required
            />
          </div>

          {error && (
            <p role="alert" style={{ margin: 0, color: 'var(--wa-danger)', fontWeight: 500 }}>
              {error}
            </p>
          )}

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button type="submit" className="wa-btn-primary">
              Send message
            </button>
            <Link to="/" className="wa-btn-secondary">
              Back to overview
            </Link>
          </div>
        </form>
      )}
    </section>
  );
}
