export function StatusPill({ state }) {
  const [label, cls] =
    state === 'Connected'
      ? ['Connected', 'pill-green']
      : state.startsWith('Error')
      ? [state, 'pill-red']
      : ['Disconnected', 'pill-gray'];
  return <span className={`pill ${cls}`}>{label}</span>;
}
