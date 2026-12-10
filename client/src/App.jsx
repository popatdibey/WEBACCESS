import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from '../../src/lib/firebase.ts';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { SkipLink } from './components/SkipLink.jsx';
import { Navbar } from './components/Navbar.jsx';
import { MotionToggle } from './components/MotionToggle.jsx';
import { useReducedMotion } from './hooks/useReducedMotion.js';
import { Home } from './pages/Home.jsx';
import { ScanProgress } from './pages/ScanProgress.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { PageDetail } from './pages/PageDetail.jsx';
import { ReviewQueue } from './pages/ReviewQueue.jsx';
import { Reports } from './pages/Reports.jsx';
import { AboutUs } from './pages/AboutUs.jsx';
import { ContactUs } from './pages/ContactUs.jsx';
import { NotFound } from './pages/NotFound.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const { reducedMotion, toggleMotion } = useReducedMotion();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
  };

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <div className="wa-shell" data-reduced-motion={reducedMotion ? 'true' : 'false'}>
          <SkipLink />
          <Navbar
            user={user}
            authReady={authReady}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
          />

          <main id="main-content" className="wa-main" tabIndex={-1}>
            {authError && (
              <div role="alert" className="wa-glass-panel" style={{ padding: 14, marginBottom: 20, color: 'var(--wa-danger)' }}>
                {authError}
              </div>
            )}
            <Routes>
              <Route path="/" element={<Home reducedMotion={reducedMotion} />} />
              <Route path="/scan/:id" element={<ScanProgress />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/dashboard/:id" element={<Dashboard />} />
              <Route path="/explorer" element={<Navigate to="/" replace />} />
              <Route path="/pages/:pageId" element={<PageDetail />} />
              <Route path="/reviews" element={<ReviewQueue />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/about" element={<AboutUs />} />
              <Route path="/contact" element={<ContactUs />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>

          <footer className="wa-footer">
            <div className="wa-footer-inner">
              <span>WebAccess · WCAG 2.2 Assessment &amp; Verified Remediation</span>
              <MotionToggle reducedMotion={reducedMotion} onToggle={toggleMotion} />
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
