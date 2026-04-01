export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center gap-2.5 py-5 text-muted text-sm">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}
