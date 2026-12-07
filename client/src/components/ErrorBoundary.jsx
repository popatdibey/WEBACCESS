import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : 'Unexpected application error',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="wa-glass-panel" style={{ maxWidth: 640, margin: '48px auto', padding: 32 }}>
          <h1 style={{ marginTop: 0, fontSize: '1.5rem' }}>Something went wrong</h1>
          <p style={{ color: 'var(--wa-text-secondary)' }}>{this.state.errorMessage}</p>
          <button
            type="button"
            className="wa-btn-primary"
            onClick={() => window.location.reload()}
          >
            Reload WebAccess
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
