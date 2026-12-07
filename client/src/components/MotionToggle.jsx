export function MotionToggle({ reducedMotion, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={reducedMotion}
      className="wa-btn-secondary"
    >
      {reducedMotion ? 'Motion: Reduced' : 'Motion: Standard'}
    </button>
  );
}
