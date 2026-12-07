import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scanApi } from '../api/scanApi.js';
import { UrlForm } from '../components/UrlForm.jsx';
import { Loader } from '../components/Loader.jsx';
import { Scene, detectSoftwareWebGL } from '../three/Scene.jsx';
import { Globe } from '../three/Globe.jsx';
import { Particles } from '../three/Particles.jsx';
import { CameraRig } from '../three/CameraRig.jsx';
import { POUR_CLUSTERS } from '../three/wcagData.js';
import { formatScore } from '../utils/formatters.js';

gsap.registerPlugin(ScrollTrigger);

const POUR_CAMERA_VIEWS = [
  { position: [0, 0.4, 7.2], lookAt: [0, 0, 0], label: 'WCAG 2.2 Core' },
  { position: [-2.6, 1.4, 5.8], lookAt: [-1.2, 0.6, 0], label: '1. Perceivable' },
  { position: [2.8, 1.3, 5.8], lookAt: [1.2, 0.6, 0], label: '2. Operable' },
  { position: [-2.4, -1.0, 5.8], lookAt: [-1.1, -0.6, 0], label: '3. Understandable' },
  { position: [2.6, -1.0, 5.8], lookAt: [1.1, -0.6, 0], label: '4. Robust' },
];

export function Home({ reducedMotion = false }) {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [activeStage, setActiveStage] = useState(0);
  const sectionRefs = useRef([]);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  useEffect(() => {
    let active = true;
    scanApi
      .listScans()
      .then((res) => {
        if (active) setScans(res.scans || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const triggers = sectionRefs.current
      .filter(Boolean)
      .map((el, idx) =>
        ScrollTrigger.create({
          trigger: el,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => setActiveStage(idx + 1),
          onEnterBack: () => setActiveStage(idx + 1),
          onLeaveBack: () => {
            if (idx === 0) setActiveStage(0);
          },
        }),
      );

    return () => {
      triggers.forEach((t) => t.kill());
    };
  }, [reducedMotion]);

  const currentCam = POUR_CAMERA_VIEWS[activeStage] || POUR_CAMERA_VIEWS[0];

  const handlePointerMove = (e) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setParallax({ x: nx, y: ny });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
      {/* Interactive 3D Hero Stage */}
      <section
        onMouseMove={handlePointerMove}
        aria-labelledby="home-hero-title"
        className="wa-hero-stage"
      >
        {/* Right-weighted 3D Globe backdrop */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 0,
          }}
        >
          <Scene
            cameraPosition={[0, 0.4, 7.2]}
            fov={44}
            reducedMotion={reducedMotion}
            enableBloom={!isSoftwareGl}
            fallbackLabel="Interactive 3D accessibility globe"
          >
            <group position={[1.7, 0, 0]}>
              <Globe reducedMotion={reducedMotion} isSoftwareGl={isSoftwareGl} scale={1.08} />
            </group>
            <Particles count={200} radius={14} reducedMotion={reducedMotion} />
            <CameraRig
              focusTarget={currentCam}
              parallax={parallax}
              enableParallax={!reducedMotion}
              reducedMotion={reducedMotion}
              transitionActive={activeStage > 0}
            />
          </Scene>
        </div>

        {/* Left semantic foreground card (solid dark rgba surface, no backdrop-filter over WebGL) */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            margin: 28,
            padding: '32px 30px',
            borderRadius: 14,
            background: 'rgba(9, 10, 26, 0.9)',
            border: '1px solid var(--wa-border)',
            gridColumn: '1 / 2',
          }}
        >
          <p style={{ margin: '0 0 12px', fontSize: '0.875rem', color: 'var(--wa-accent)', fontWeight: 600 }}>
            WCAG 2.2 Level A &amp; AA · Isolated Fix Verification
          </p>
          <h1
            id="home-hero-title"
            style={{
              margin: '0 0 14px',
              fontSize: 'clamp(2rem, 3.6vw, 3.1rem)',
              lineHeight: 1.12,
              maxWidth: '16ch',
            }}
          >
            Make the web work for everyone.
          </h1>
          <p style={{ margin: '0 0 24px', maxWidth: '58ch', color: 'var(--wa-text-secondary)', fontSize: '1rem' }}>
            WebAccess crawls same-origin pages, runs automated WCAG 2.2 and keyboard/focus checks, generates rule and
            AI patches, and re-tests every fix on an isolated copy of the page before recommending it.
          </p>

          <UrlForm />

          <div style={{ marginTop: 22, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/explorer" className="wa-btn-secondary">
              See how it works
            </Link>
            <Link to="/dashboard" className="wa-btn-secondary">
              Open dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Scroll-driven 4 POUR Principles Dive */}
      <section aria-labelledby="pour-story-heading" style={{ display: 'grid', gap: 18 }}>
        <div className="wa-toolbar">
          <div>
            <h2 id="pour-story-heading" style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>
              Four Pillars of Verified Accessibility
            </h2>
            <p style={{ margin: 0, color: 'var(--wa-text-secondary)' }}>
              Scroll or select any principle to inspect how WebAccess audits and verifies remediation across WCAG 2.2.
            </p>
          </div>
          <div className="wa-segmented" role="group" aria-label="Focus POUR principle">
            {POUR_CLUSTERS.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                className="wa-segment-btn"
                aria-pressed={activeStage === idx + 1}
                onClick={() => setActiveStage(idx + 1)}
              >
                {c.number}. {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="wa-grid-2">
          {POUR_CLUSTERS.map((cluster, idx) => {
            const isCurrent = activeStage === idx + 1;
            return (
              <article
                key={cluster.id}
                ref={(el) => {
                  sectionRefs.current[idx] = el;
                }}
                className="wa-metric-cell"
                style={{
                  borderColor: isCurrent ? 'var(--wa-border-strong)' : 'var(--wa-border)',
                  transition: 'border-color 180ms ease',
                }}
              >
                <div style={{ fontSize: '0.8125rem', color: cluster.color, fontWeight: 600, marginBottom: 6 }}>
                  0{cluster.number}. {cluster.name}
                </div>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.125rem' }}>{cluster.name} Compliance</h3>
                <p style={{ margin: 0, color: 'var(--wa-text-secondary)', fontSize: '0.9375rem' }}>
                  {cluster.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Recent Scans Table */}
      <section className="wa-glass-panel" style={{ padding: 28 }} aria-labelledby="recent-scans-heading">
        <div className="wa-toolbar" style={{ marginBottom: 16 }}>
          <h2 id="recent-scans-heading" style={{ margin: 0, fontSize: '1.25rem' }}>
            Recent Accessibility Scans
          </h2>
          <Link to="/reviews" className="wa-nav-link" style={{ minHeight: 40 }}>
            Open human review queue
          </Link>
        </div>

        {loading ? (
          <Loader label="Loading recent scans..." />
        ) : scans.length === 0 ? (
          <p style={{ color: 'var(--wa-text-secondary)', margin: 0 }}>
            No scans queued yet. Enter a public website URL above to launch your first WCAG 2.2 audit.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="wa-table">
              <thead>
                <tr>
                  <th scope="col">Target URL</th>
                  <th scope="col">Status</th>
                  <th scope="col">Progress</th>
                  <th scope="col">Score</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {scans.slice(0, 8).map((scan) => (
                  <tr key={scan.id}>
                    <td>{scan.url}</td>
                    <td>{scan.status}</td>
                    <td className="tabular-nums">{scan.progress}%</td>
                    <td className="tabular-nums" style={{ color: 'var(--wa-accent)', fontWeight: 600 }}>
                      {formatScore(scan.score)}
                    </td>
                    <td>
                      <Link to={`/dashboard/${scan.id}`} className="wa-nav-link" style={{ minHeight: 36 }}>
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Subtle fixed bottom-right scroll position readout */}
      <div
        aria-live="polite"
        style={{
          position: 'fixed',
          right: 20,
          bottom: 76,
          zIndex: 25,
          padding: '8px 14px',
          borderRadius: 8,
          background: 'rgba(9, 10, 26, 0.92)',
          border: '1px solid var(--wa-border)',
          fontSize: '0.8125rem',
          color: 'var(--wa-text-secondary)',
        }}
      >
        <span className="tabular-nums" style={{ color: 'var(--wa-accent)', fontWeight: 600 }}>
          0{activeStage + 1} / 05
        </span>{' '}
        · {currentCam.label}
      </div>
    </div>
  );
}
