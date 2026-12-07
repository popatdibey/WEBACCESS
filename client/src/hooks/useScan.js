import { useCallback, useEffect, useState } from 'react';
import { scanApi } from '../api/scanApi.js';

const ACTIVE_STATUSES = new Set(['queued', 'crawling', 'testing', 'remediating', 'verifying']);

export function useScan(scanId, { pollWhileActive = false } = {}) {
  const [scan, setScan] = useState(null);
  const [violations, setViolations] = useState([]);
  const [scansList, setScansList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadScanData = useCallback(async () => {
    try {
      const listRes = await scanApi.listScans();
      const allScans = listRes.scans || [];
      setScansList(allScans);

      const targetId = scanId || allScans[0]?.id;
      if (!targetId) {
        setScan(null);
        setViolations([]);
        setLoading(false);
        return false;
      }

      const [scanData, violationData] = await Promise.all([
        scanApi.getScan(targetId),
        scanApi.getViolations(targetId),
      ]);
      setScan(scanData);
      setViolations(violationData.violations || []);
      setError('');
      setLoading(false);

      return ACTIVE_STATUSES.has(scanData.status);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load scan data.');
      setLoading(false);
      return false;
    }
  }, [scanId]);

  useEffect(() => {
    let active = true;
    let timer = null;

    async function run() {
      if (!active) return;
      const isActiveScan = await loadScanData();
      if (active && pollWhileActive && isActiveScan) {
        timer = setTimeout(run, 2000);
      }
    }

    setLoading(true);
    run();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [loadScanData, pollWhileActive]);

  return {
    scan,
    violations,
    scansList,
    loading,
    error,
    refresh: loadScanData,
  };
}
