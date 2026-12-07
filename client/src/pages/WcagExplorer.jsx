import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Table2, Box } from 'lucide-react';
import { Scene } from '../three/Scene.jsx';
import { WcagGraph3D } from '../three/WcagGraph3D.jsx';
import { POUR_CLUSTERS } from '../three/wcagData.js';
import { useGraphData } from '../three/useGraphData.js';
import { NodeInfoCard } from '../components/NodeInfoCard.jsx';
import { TextAlternative } from '../components/TextAlternative.jsx';

export function WcagExplorer({ reducedMotion = false }) {
  const [selectedScanId, setSelectedScanId] = useState('');
  const [principleFilter, setPrincipleFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNode, setSelectedNode] = useState(null);
  const [tableView, setTableView] = useState(false);
  const [cameraPreset, setCameraPreset] = useState(null);

  const {
    nodes,
    links,
    totalMappedViolations,
    activeScanId,
    scanStatus,
    scansList,
  } = useGraphData(selectedScanId, {
    principleFilter,
    levelFilter,
    searchQuery,
  });

  const navigableNodes = useMemo(
    () => nodes.filter((n) => n.highlighted && n.level !== 'Root'),
    [nodes],
  );

  const handleResetView = useCallback(() => {
    setSelectedNode(null);
    setCameraPreset({ position: [0, 1.5, 13.5], lookAt: [0, 0, 0], nonce: Date.now() });
  }, []);

  const handleSelectPrinciple = (id) => {
    setPrincipleFilter(id);
    if (id === 'all') {
      handleResetView();
      return;
    }
    const cluster = POUR_CLUSTERS.find((c) => c.id === id);
    if (cluster) {
      const [ax, ay, az] = cluster.anchor;
      setCameraPreset({
        position: [ax * 1.15, ay + 1.4, az + 6.2],
        lookAt: [ax, ay, az],
        nonce: Date.now(),
      });
    }
  };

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

      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        if (navigableNodes.length === 0) return;
        event.preventDefault();
        const currentIdx = selectedNode
          ? navigableNodes.findIndex((n) => n.id === selectedNode.id)
          : -1;
        const delta = event.key === 'ArrowRight' ? 1 : -1;
        const nextIdx =
          currentIdx === -1
            ? 0
            : (currentIdx + delta + navigableNodes.length) % navigableNodes.length;
        setCameraPreset(null);
        setSelectedNode(navigableNodes[nextIdx]);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigableNodes, selectedNode, handleResetView]);

  const liveSelectedNode = useMemo(() => {
    if (!selectedNode) return null;
    return nodes.find((n) => n.id === selectedNode.id) || selectedNode;
  }, [nodes, selectedNode]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <section
        style={{
          padding: 24,
          borderRadius: 16,
          background: 'rgba(15, 16, 38, 0.92)',
          border: '1px solid var(--wa-border)',
        }}
        aria-labelledby="explorer-heading"
      >
        <div className="wa-toolbar" style={{ marginBottom: 16 }}>
          <div>
            <h1 id="explorer-heading" style={{ margin: '0 0 6px' }}>
              WCAG 2.2 Graph Explorer
            </h1>
            <p style={{ margin: 0, color: 'var(--wa-text-secondary)', fontSize: '0.9375rem' }}>
              Explore Perceivable, Operable, Understandable, and Robust criteria mapped to live scan violations ({' '}
              <strong className="tabular-nums" style={{ color: totalMappedViolations > 0 ? 'var(--wa-danger)' : 'var(--wa-accent)' }}>
                {totalMappedViolations}
              </strong>{' '}
              active violations{scanStatus ? ` · status: ${scanStatus}` : ''}).
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="wa-btn-secondary"
              aria-pressed={tableView}
              onClick={() => setTableView((prev) => !prev)}
            >
              {tableView ? <Box size={16} aria-hidden="true" /> : <Table2 size={16} aria-hidden="true" />}
              <span>{tableView ? '3D graph view' : 'Accessible table view'}</span>
            </button>
            <button type="button" className="wa-btn-secondary" onClick={handleResetView}>
              <RotateCcw size={16} aria-hidden="true" />
              <span>Reset view</span>
            </button>
            <Link to={activeScanId ? `/dashboard/${activeScanId}` : '/dashboard'} className="wa-btn-primary">
              Open dashboard
            </Link>
          </div>
        </div>

        <div className="wa-toolbar" style={{ gap: 12 }}>
          <div className="wa-segmented" role="group" aria-label="Filter by POUR principle">
            <button
              type="button"
              className="wa-segment-btn"
              aria-pressed={principleFilter === 'all'}
              onClick={() => handleSelectPrinciple('all')}
            >
              All POUR
            </button>
            {POUR_CLUSTERS.map((cluster) => (
              <button
                key={cluster.id}
                type="button"
                className="wa-segment-btn"
                aria-pressed={principleFilter === cluster.id}
                onClick={() => handleSelectPrinciple(cluster.id)}
              >
                {cluster.number}. {cluster.name}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="wa-segmented" role="group" aria-label="Filter by WCAG level">
              {['all', 'A', 'AA'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className="wa-segment-btn"
                  aria-pressed={levelFilter === lvl}
                  onClick={() => setLevelFilter(lvl)}
                >
                  {lvl === 'all' ? 'Level A & AA' : `Level ${lvl}`}
                </button>
              ))}
            </div>

            <label htmlFor="explorer-search" className="wa-skip-link">
              Search WCAG criteria
            </label>
            <input
              id="explorer-search"
              type="search"
              className="wa-input"
              style={{ minHeight: 42, width: 220, fontSize: '0.875rem' }}
              placeholder="Search e.g. 1.4.3 or alt"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            {scansList.length > 0 && (
              <select
                aria-label="Select scan to overlay violations"
                className="wa-select"
                value={activeScanId}
                onChange={(e) => setSelectedScanId(e.target.value)}
              >
                {scansList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.url}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </section>

      {!tableView ? (
        <section
          aria-label="Interactive 3D WCAG 2.2 network canvas"
          style={{
            position: 'relative',
            height: 540,
            borderRadius: 16,
            border: '1px solid var(--wa-border)',
            background: '#070615',
            overflow: 'hidden',
          }}
        >
          <Scene
            reducedMotion={reducedMotion}
            fallbackLabel="WebGL 3D scene unavailable. Switch to Accessible table view above to inspect all WCAG 2.2 criteria."
          >
            <WcagGraph3D
              nodes={nodes}
              links={links}
              selectedNode={liveSelectedNode}
              reducedMotion={reducedMotion}
              cameraPreset={cameraPreset}
              onSelectNode={(node) => {
                setCameraPreset(null);
                setSelectedNode(node);
              }}
            />
          </Scene>

          <div
            style={{
              position: 'absolute',
              left: 16,
              bottom: 16,
              padding: '8px 14px',
              borderRadius: 8,
              background: 'rgba(9, 10, 26, 0.88)',
              border: '1px solid var(--wa-border)',
              color: 'var(--wa-text-secondary)',
              fontSize: '0.8125rem',
              pointerEvents: 'none',
            }}
          >
            Drag to orbit · Scroll to zoom · Left/Right arrows cycle criteria · Escape resets view
          </div>
        </section>
      ) : null}

      {liveSelectedNode && (
        <NodeInfoCard
          node={liveSelectedNode}
          scanId={activeScanId}
          onClose={() => setSelectedNode(null)}
        />
      )}

      {tableView && (
        <TextAlternative
          nodes={nodes}
          selectedNodeId={liveSelectedNode?.id || null}
          onSelectNode={(node) => {
            setCameraPreset(null);
            setSelectedNode(node);
          }}
        />
      )}
    </div>
  );
}
