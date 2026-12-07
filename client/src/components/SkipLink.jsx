export function SkipLink({ targetId = 'main-content', label = 'Skip to main content' }) {
  return (
    <a href={`#${targetId}`} className="wa-skip-link">
      {label}
    </a>
  );
}
