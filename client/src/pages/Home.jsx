import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Move3d,
  RotateCcw,
  Table2,
} from 'lucide-react';
import { scanApi } from '../api/scanApi.js';
import { UrlForm } from '../components/UrlForm.jsx';
import { Loader } from '../components/Loader.jsx';
import { NodeInfoCard } from '../components/NodeInfoCard.jsx';
import { TextAlternative } from '../components/TextAlternative.jsx';
import { Scene, detectSoftwareWebGL } from '../three/Scene.jsx';
import { WcagOrbitGlobe3D } from '../three/WcagOrbitGlobe3D.jsx';
import { useGraphData } from '../three/useGraphData.js';
import { formatScore } from '../utils/formatters.js';

const ACTIVE_STATUSES = new Set(['queued', 'crawling', 'testing', 'remediating', 'verifying']);

export function Home({ reducedMotion = false }) {
  const location = useLocation();
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inlineScanId, setInlineScanId] = useState('');
  const [inlineScan, setInlineScan] = useState(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [cameraPreset, setCameraPreset] = useState(null);
  const [tableView, setTableView] = useState(false);

  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  const { nodes, totalMappedViolations, activeScanId, refresh: refreshGraph } = useGraphData(
    inlineScanId,
  );

  const refreshScans = useCallback(async () => {
    try {
      const res = await scanApi.listScans();
      setScans(res.scans || []);
    } catch {
      // ignore initial list error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshScans();
  }, [refreshScans]);

  useEffect(() => {
    if (location.hash === '#wcag-rules-details') {
      setTableView(true);
      const timer = setTimeout(() => {
        document.getElementById('wcag-rules-details')?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [location.hash]);

  useEffect(() => {
    if (!inlineScanId) return undefined;
    let active = true;
    let timer = null;

    async function pollInline() {
      if (!active) return;
      try {
        const data = await scanApi.getScan(inlineScanId);
        if (!active) return;
        setInlineScan(data);
        if (ACTIVE_STATUSES.has(data.status)) {
          timer = setTimeout(pollInline, 1600);
        } else {
          refreshScans();
          refreshGraph();
        }
      } catch {
        // stop polling on fetch error
      }
    }

    pollInline();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [inlineScanId, refreshScans, refreshGraph]);

  const navigableNodes = useMemo(
    () => nodes.filter((n) => n.highlighted && n.level !== 'Root' && n.level !== 'Principle'),
    [nodes],
  );

  const activeRuleNode = useMemo(() => {
    const candidate = hoveredNode || selectedNode;
    if (!candidate) return null;
    return nodes.find((n) => n.id === candidate.id) || candidate;
  }, [hoveredNode, selectedNode, nodes]);

  const handleResetView = useCallback(() => {
    setSelectedNode(null);
    setHoveredNode(null);
    setCameraPreset({ position: [0, 1.15, 9.2], lookAt: [0, 0, 0], nonce: Date.now() });
  }, []);

  const handleStepRule = useCallback(
    (delta) => {
      if (navigableNodes.length === 0) return;
      const current = activeRuleNode
        ? navigableNodes.findIndex((n) => n.id === activeRuleNode.id)
        : -1;
      const nextIdx =
        current === -1
          ? 0
          : (current + delta + navigableNodes.length) % navigableNodes.length;
      setCameraPreset(null);
      setHoveredNode(null);
      setSelectedNode(navigableNodes[nextIdx]);
    },
    [navigableNodes, activeRuleNode],
  );

  const handleHoverNode = useCallback((node, leftId) => {
    if (node) {
      setHoveredNode(node);
      return;
    }
    if (leftId) {
      setHoveredNode((prev) => (prev?.id === leftId ? null : prev));
    } else {
      setHoveredNode(null);
    }
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') {
        if (event.key === 'Escape') {
          event.target.blur();
        }
        return;
      }

      if (event.key === 'Escape') {
        handleResetView();
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleStepRule(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handleStepRule(-1);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleResetView, handleStepRule]);

  const primaryResultScan = inlineScan || scans.find((s) => s.status === 'completed') || scans[0];
  const isInlineRunning = inlineScan && ACTIVE_STATUSES.has(inlineScan.status);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Sketch-Inspired Top Hero: WebAccess Intro + Draggable 3D Orb & Orbiting WCAG 2.2 Dots */}
      <section aria-labelledby="home-hero-title" className="wa-sketch-hero">
        <div className="wa-sketch-hero-grid">
          <div className="wa-hero-left">
            <p style={{ margin: '0 0 8px', fontSize: '0.8125rem', color: 'var(--wa-accent)', fontWeight: 700 }}>
              WebAccess · WCAG 2.2 Level A &amp; AA
            </p>
            <h1
              id="home-hero-title"
              style={{
                margin: '0 0 12px',
                fontSize: 'clamp(1.85rem, 3.2vw, 2.7rem)',
                lineHeight: 1.12,
              }}
            >
              Make the web work for everyone.
            </h1>
            <p style={{ margin: '0 0 22px', color: 'var(--wa-text-secondary)', fontSize: '0.96875rem' }}>
              Drag the 3D accessibility globe to rotate it freely. Hover or tap any dot on the orbiting rings to inspect WCAG 2.2 rules.
            </p>

            <button
              type="button"
              className="wa-btn-studio"
              onClick={() => {
                document.getElementById('scan-url-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <span>Scroll down</span>
              <ArrowDown size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Unobstructed 3D Movable Orb + Orbiting Rule Dots Stage */}
          <div
            className="wa-orb-stage"
            role="region"
            aria-label="Interactive 3D WCAG 2.2 orb with orbiting rule dots. Drag to rotate in 3D."
          >
            <Scene
              cameraPosition={[0, 1.15, 9.2]}
              fov={44}
              reducedMotion={reducedMotion}
              enableBloom={false}
              fallbackLabel="Interactive 3D WCAG 2.2 orb"
            >
              <WcagOrbitGlobe3D
                nodes={nodes}
                selectedNode={selectedNode}
                hoveredNode={hoveredNode}
                onSelectNode={(node) => {
                  setCameraPreset(null);
                  setSelectedNode(node);
                }}
                onHoverNode={handleHoverNode}
                reducedMotion={reducedMotion}
                cameraPreset={cameraPreset}
                isSoftwareGl={isSoftwareGl}
              />
            </Scene>
          </div>
        </div>

        {/* Bottom Rule Readout + 3D Controls */}
        <div className="wa-hero-bottom-bar">
          <div aria-live="polite" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <Move3d size={18} aria-hidden="true" style={{ color: 'var(--wa-accent)', flexShrink: 0 }} />
            {activeRuleNode ? (
              <>
                <strong className="tabular-nums" style={{ color: 'var(--wa-accent)', fontSize: '0.9375rem' }}>
                  WCAG {activeRuleNode.id} · {activeRuleNode.title}
                </strong>
                <span style={{ color: 'var(--wa-text-muted)', fontSize: '0.875rem' }}>
                  Level {activeRuleNode.level} · {activeRuleNode.impact}
                </span>
              </>
            ) : (
              <>
                <strong style={{ color: 'var(--wa-text-primary)', fontSize: '0.9375rem' }}>
                  Dots contain WCAG 2.2 Rules
                </strong>
                <span className="tabular-nums" style={{ color: 'var(--wa-text-muted)', fontSize: '0.875rem' }}>
                  Drag orb to rotate 3D · Hover or tap any dot · {navigableNodes.length} rules ({totalMappedViolations} violations)
                </span>
              </>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="wa-btn-secondary"
              style={{ minHeight: 40, padding: '6px 12px', fontSize: '0.8125rem' }}
              onClick={() => handleStepRule(-1)}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Previous rule</span>
            </button>
            <button
              type="button"
              className="wa-btn-secondary"
              style={{ minHeight: 40, padding: '6px 12px', fontSize: '0.8125rem' }}
              onClick={() => handleStepRule(1)}
            >
              <span>Next rule</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="wa-btn-secondary"
              style={{ minHeight: 40, padding: '6px 12px', fontSize: '0.8125rem' }}
              aria-pressed={tableView}
              onClick={() => setTableView((prev) => !prev)}
            >
              <Table2 size={15} aria-hidden="true" />
              <span>{tableView ? 'Hide rules table' : 'Details about Rules'}</span>
            </button>
            {selectedNode && (
              <button
                type="button"
                className="wa-btn-secondary"
                style={{ minHeight: 40, padding: '6px 12px', fontSize: '0.8125rem' }}
                onClick={handleResetView}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Reset 3D view</span>
              </button>
            )}
          </div>
        </div>

        {activeRuleNode && (
          <NodeInfoCard
            node={activeRuleNode}
            scanId={activeScanId}
            onClose={() => {
              setHoveredNode(null);
              setSelectedNode(null);
            }}
          />
        )}
      </section>

      {/* Sketch Section: Enter your website URL -> scan-in-progress -> Results & Human Review Queue */}
      <section
        id="scan-url-section"
        className="wa-open-section"
        style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
        aria-labelledby="scan-url-heading"
      >
        <div>
          <h2 id="scan-url-heading" style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>
            Enter your website URL
          </h2>
          <p style={{ margin: 0, color: 'var(--wa-text-secondary)', fontSize: '0.9375rem' }}>
            Start a scan right here, track progress in place, and open full results when ready.
          </p>
        </div>

        <UrlForm
          navigateOnCreate={false}
          submitLabel="Enter"
          showLabel={false}
          onScanCreated={(created) => {
            setInlineScanId(created.id);
            setInlineScan(created);
          }}
        />

        {/* Inline scan-in-progress readout matching the user's sketch */}
        {inlineScan && (
          <div
            aria-live="polite"
            style={{
              padding: 16,
              borderRadius: 12,
              background: 'rgba(255, 255, 255, 0.28)',
              border: '1px solid rgba(15, 23, 42, 0.16)',
              display: 'grid',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span style={{ fontWeight: 600, color: isInlineRunning ? 'var(--wa-accent)' : 'var(--wa-text-primary)' }}>
                {isInlineRunning
                  ? `scan-in-progress.... (${inlineScan.status})`
                  : `Scan ${inlineScan.status}: ${inlineScan.url}`}
              </span>
              <span className="tabular-nums" style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--wa-text-secondary)' }}>
                {inlineScan.progress}%{inlineScan.score != null ? ` · Score ${formatScore(inlineScan.score)} / 100` : ''}
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={inlineScan.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Current scan progress"
              style={{
                height: 10,
                borderRadius: 5,
                background: 'rgba(15, 23, 42, 0.12)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${inlineScan.progress}%`,
                  height: '100%',
                  background: inlineScan.status === 'failed' ? 'var(--wa-danger)' : 'var(--wa-accent)',
                  transition: 'width 240ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </div>
          </div>
        )}

        {/* Stacked/Grouped Action Buttons: Results -> Human Review Queue */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            {primaryResultScan ? (
              <Link
                to={`/scan/${primaryResultScan.id}?results=1`}
                className="wa-btn-primary"
              >
                <span>Results</span>
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            ) : (
              <Link to="/reports" className="wa-btn-primary">
                <span>Results</span>
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            )}

            <Link to="/reviews" className="wa-btn-secondary">
              Human Review Queue
            </Link>
          </div>

          <button
            type="button"
            className="wa-btn-secondary"
            style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.8125rem' }}
            onClick={() => {
              document.getElementById('recent-scans-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <span>Recent website scans</span>
            <ArrowDown size={14} aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Expandable WCAG 2.2 Rules Reference (linked from Menu -> Details about Rules) */}
      {tableView && (
        <div id="wcag-rules-details">
          <TextAlternative
            nodes={nodes}
            selectedNodeId={activeRuleNode?.id || null}
            onSelectNode={(node) => {
              setCameraPreset(null);
              setSelectedNode(node);
            }}
          />
        </div>
      )}

      {/* Responsive Recent Website Scans List (Transparent over sky-blue canvas) */}
      <section
        id="recent-scans-section"
        className="wa-open-section"
        aria-labelledby="recent-scans-heading"
      >
        <div className="wa-toolbar" style={{ marginBottom: 16 }}>
          <div>
            <h2 id="recent-scans-heading" style={{ margin: '0 0 4px', fontSize: '1.25rem' }}>
              Recent Website Scans
            </h2>
            <p style={{ margin: 0, color: 'var(--wa-text-secondary)', fontSize: '0.9rem' }}>
              Select any scan to inspect its summary, charts, real-world user impact, and verified patches.
            </p>
          </div>
          <Link to="/reports" className="wa-btn-secondary">
            All reports
          </Link>
        </div>

        {loading ? (
          <Loader label="Loading recent scans..." />
        ) : scans.length === 0 ? (
          <p style={{ color: 'var(--wa-text-secondary)', margin: 0 }}>
            No scans queued yet. Enter a public website URL above to launch your first WCAG 2.2 audit.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {scans.slice(0, 6).map((scan) => (
              <article key={scan.id} className="wa-scan-row">
                <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                  <strong style={{ display: 'block', color: 'var(--wa-text-primary)', wordBreak: 'break-word' }}>
                    {scan.url}
                  </strong>
                  <div style={{ fontSize: '0.875rem', color: 'var(--wa-text-secondary)', marginTop: 4, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <span>Status: {scan.status}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums" style={{ color: 'var(--wa-accent)', fontWeight: 700 }}>
                      Score: {formatScore(scan.score)} / 100
                    </span>
                  </div>
                </div>

                <Link
                  to={`/scan/${scan.id}?results=1`}
                  className="wa-btn-primary"
                  style={{ minHeight: 40, padding: '8px 16px', fontSize: '0.875rem' }}
                >
                  Show Results
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
