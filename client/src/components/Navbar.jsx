import { NavLink } from 'react-router-dom';

export function Navbar({ user, authReady, onSignIn, onSignOut }) {
  const navItems = [
    { to: '/', label: 'Overview', end: true },
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/explorer', label: 'WCAG Explorer' },
    { to: '/reviews', label: 'Review Queue' },
    { to: '/reports', label: 'Reports' },
  ];

  return (
    <header className="wa-header">
      <div className="wa-header-inner">
        <NavLink to="/" className="wa-brand">
          WebAccess
        </NavLink>

        <nav aria-label="Primary navigation" className="wa-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="wa-nav-link"
              aria-current={undefined}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div style={{ flexShrink: 0 }}>
          {authReady && user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="wa-btn-secondary"
              aria-label={`Sign out ${user.displayName || user.email || 'user'}`}
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="wa-btn-primary"
            >
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
