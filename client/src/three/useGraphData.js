import { useCallback, useEffect, useMemo, useState } from 'react';
import { scanApi } from '../api/scanApi.js';
import { WCAG_LINKS, WCAG_NODES } from './wcagData.js';

const ACTIVE_STATUSES = new Set(['queued', 'crawling', 'testing', 'remediating', 'verifying']);

export function useGraphData(scanId, { principleFilter = 'all', levelFilter = 'all', searchQuery = '' } = {}) {
  const [countsByCriterion, setCountsByCriterion] = useState({});
  const [scanStatus, setScanStatus] = useState('');
  const [activeScanId, setActiveScanId] = useState(scanId || '');
  const [scansList, setScansList] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadGraph = useCallback(async () => {
    try {
      const listRes = await scanApi.listScans();
      const scans = listRes.scans || [];
      setScansList(scans);
      const targetId = scanId || scans[0]?.id || '';
      setActiveScanId(targetId);

      if (!targetId) {
        setCountsByCriterion({});
        setScanStatus('');
        return false;
      }

      const graph = await scanApi.getGraph(targetId);
      setCountsByCriterion(graph.countsByCriterion || {});
      setScanStatus(graph.status || '');
      return ACTIVE_STATUSES.has(graph.status);
    } catch {
      return false;
    } finally {
      setLoading(false);
    }
  }, [scanId]);

  useEffect(() => {
    let active = true;
    let timer = null;
    setLoading(true);

    async function poll() {
      if (!active) return;
      const shouldPoll = await loadGraph();
      if (active && shouldPoll) {
        timer = setTimeout(poll, 2000);
      }
    }

    poll();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [loadGraph]);

  const enrichedNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return WCAG_NODES.map((node) => {
      const violationCount = Number(countsByCriterion[node.id] || 0);
      const matchesPrinciple =
        principleFilter === 'all' ||
        node.principle === 'root' ||
        node.principle === principleFilter;
      const matchesLevel =
        levelFilter === 'all' ||
        node.level === 'Root' ||
        node.level === 'Principle' ||
        node.level === levelFilter;
      const matchesSearch =
        !q ||
        node.id.toLowerCase().includes(q) ||
        node.title.toLowerCase().includes(q) ||
        (node.rules || []).some((r) => r.toLowerCase().includes(q));

      const highlighted = matchesPrinciple && matchesLevel && matchesSearch;
      return {
        ...node,
        violationCount,
        highlighted,
      };
    });
  }, [countsByCriterion, principleFilter, levelFilter, searchQuery]);

  const totalMappedViolations = useMemo(
    () => Object.values(countsByCriterion).reduce((sum, n) => sum + Number(n || 0), 0),
    [countsByCriterion],
  );

  return {
    nodes: enrichedNodes,
    links: WCAG_LINKS,
    countsByCriterion,
    totalMappedViolations,
    activeScanId,
    scanStatus,
    scansList,
    loading,
    refresh: loadGraph,
  };
}
