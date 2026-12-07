import { useEffect, useState } from 'react';

const STORAGE_KEY = 'webaccess_reduced_motion';

export function useReducedMotion() {
  const [systemPrefers, setSystemPrefers] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [manualOff, setManualOff] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (event) => setSystemPrefers(event.matches);
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  const toggleMotion = () => {
    setManualOff((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      }
      return next;
    });
  };

  return {
    reducedMotion: systemPrefers || manualOff,
    manualOff,
    systemPrefers,
    toggleMotion,
  };
}
