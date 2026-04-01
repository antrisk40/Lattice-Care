const ALL_WARDS = ['ICU_A', 'ICU_B', 'ER', 'SYSTEM'];

export { ALL_WARDS };

export function WardTabs({ ward, onChange }) {
  return (
    <div className="flex gap-1.5 flex-wrap mb-3">
      <button className={`ward-tab ${ward === '' ? 'active' : ''}`} onClick={() => onChange('')}>All</button>
      {ALL_WARDS.map(w => (
        <button key={w} className={`ward-tab ${ward === w ? 'active' : ''}`} onClick={() => onChange(w)}>{w}</button>
      ))}
    </div>
  );
}
