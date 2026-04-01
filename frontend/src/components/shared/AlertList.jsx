export function AlertList({ alerts = [] }) {
  if (alerts.length === 0) {
    return <p className="text-muted text-sm py-3">No alerts yet. Log vitals from a nurse account to trigger.</p>;
  }
  return (
    <div className="flex flex-col gap-2 mt-3">
      {alerts.map((a, i) => (
        <div key={`${a.vitalsRecordId}-${i}`} className="alert-item">
          <div className="alert-vitals">
            <span>❤️ {a.heartRate}</span>
            <span>🫱 {a.systolicBP}/{a.diastolicBP}</span>
            <span>🫁 {a.oxygenSpO2}%</span>
          </div>
          <div className="alert-meta">
            Patient <strong>{a.mrn}</strong> · {a.patientName} · {a.ward || '?'} ·{' '}
            by <strong>{a.recordedBy}</strong> · {new Date(a.recordedAt).toLocaleTimeString()}
          </div>
        </div>
      ))}
    </div>
  );
}
