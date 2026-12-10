import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

export function Navbar({ user, authReady, onSignIn, onSignOut }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const drawerRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        buttonRef.current?.focus();
      }
    }

    function handlePointerDown(e) {
      if (
        drawerRef.current &&
        !drawerRef.current.contains(e.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [menuOpen]);

  const drawerLinks = [
    { to: '/', label: 'Overview', end: true },
    { to: '/reports', label: 'Reports' },
    { to: '/reviews', label: 'Review Queue' },
    { to: '/#wcag-rules-details', label: 'Details about Rules' },
    { to: '/about', label: 'About Us' },
    { to: '/contact', label: 'Contact Us' },
  ];

  return (
    <header className="wa-header">
      <div className="wa-header-inner">
        <NavLink to="/" className="wa-brand">
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <rect width="24" height="24" rx="6" fill="#1d4ed8" />
            <circle cx="8.5" cy="9" r="2.2" fill="#ffffff" />
            <circle cx="15.5" cy="9" r="2.2" fill="#93c5fd" />
            <path d="M7.5 15.5c1.2 1.6 7.8 1.6 9 0" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>WebAccess</span>
        </NavLink>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, position: 'relative' }}>
          {authReady && user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="wa-btn-secondary"
              style={{ minHeight: 42, padding: '6px 14px', fontSize: '0.875rem' }}
              aria-label={`Sign out ${user.displayName || user.email || 'user'}`}
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="wa-btn-secondary"
              style={{ minHeight: 42, padding: '6px 14px', fontSize: '0.875rem' }}
            >
              Sign in
            </button>
          )}

          <button
            ref={buttonRef}
            type="button"
            className="wa-btn-primary"
            style={{ minHeight: 44, minWidth: 44, padding: '8px 12px' }}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="wa-nav-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>

          {menuOpen && (
            <nav
              id="wa-nav-drawer"
              ref={drawerRef}
              aria-label="Primary navigation"
              className="wa-menu-drawer"
            >
              {drawerLinks.map((item) =>
                item.to.includes('#') ? (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="wa-menu-drawer-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className="wa-menu-drawer-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </NavLink>
                ),
              )}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
