import { useState } from 'react';
import { gqlRequest } from '../../lib/api';
import { FieldError } from '../ui/FieldError';
import { Message } from '../ui/Message';

export function PatientPicker({ patients, selectedId, onSelect, onRefresh, loading, userWard }) {
  return (
    <div className="card">
      <div className="card-header">
        <h3>Ward patients</h3>
        <span className="pill pill-blue">{userWard || '—'}</span>
      </div>
      <button className="btn btn-ghost w-full mb-3" onClick={onRefresh} disabled={loading}>
        {loading ? '…' : 'Refresh list'}
      </button>
      {loading ? null : patients.length === 0 ? (
        <p className="text-muted text-sm py-3">No patients in your ward.</p>
      ) : (
        <select
          className="w-full p-2.5 border border-border rounded-lg text-sm bg-surface"
          value={selectedId}
          onChange={e => onSelect(e.target.value)}
        >
          <option value="">— Select patient —</option>
          {patients.map(p => (
            <option key={p.id} value={p.id}>
              {p.mrn} · {p.firstName} {p.lastName} · {p.status}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

export function VitalsForm({ patientId, token, onSuccess }) {
  const [vitals, setVitals] = useState({ heartRate: 88, systolicBP: 118, diastolicBP: 76, oxygenSpO2: 97 });
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ text: '', error: false });

  const fields = [
    { key: 'heartRate',    label: 'Heart rate (bpm)',    suffix: 'bpm' },
    { key: 'systolicBP',  label: 'Systolic BP (mmHg)',  suffix: 'mmHg' },
    { key: 'diastolicBP', label: 'Diastolic BP (mmHg)', suffix: 'mmHg' },
    { key: 'oxygenSpO2',  label: 'SpO₂ (%)',            suffix: '%' },
  ];

  const submit = async e => {
    e.preventDefault();
    if (!patientId) { setMsg({ text: 'Select a patient first.', error: true }); return; }
    setSubmitting(true);
    setMsg({ text: '', error: false });
    try {
      const data = await gqlRequest(
        `mutation V($p:ID!,$hr:Int!,$sb:Int!,$db:Int!,$o2:Int!){
          addVitals(patientId:$p,heartRate:$hr,systolicBP:$sb,diastolicBP:$db,oxygenSpO2:$o2){id recordedAt}
        }`,
        { p: patientId, hr: Number(vitals.heartRate), sb: Number(vitals.systolicBP), db: Number(vitals.diastolicBP), o2: Number(vitals.oxygenSpO2) },
        token
      );
      setMsg({ text: `Vitals saved (${data.addVitals.id}) — alert broadcast to ward.`, error: false });
      if (onSuccess) onSuccess();
    } catch (err) {
      setMsg({ text: `Error: ${err.message}`, error: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3>Log vitals</h3>
        <span className="pill pill-gray">Real-time alert</span>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3">
        {fields.map(f => (
          <label key={f.key} className="flex flex-col gap-1.5 text-xs text-muted font-semibold">
            {f.label}
            <input
              type="number"
              className="p-2.5 border border-border rounded-lg text-sm bg-surface focus:border-primary focus:outline-none"
              value={vitals[f.key]}
              onChange={e => setVitals(v => ({ ...v, [f.key]: e.target.value }))}
            />
          </label>
        ))}
        <button type="submit" className="btn btn-primary mt-1" disabled={submitting || !patientId}>
          {submitting ? 'Submitting…' : 'Submit vitals'}
        </button>
        {msg.text && <Message error={msg.error}>{msg.text}</Message>}
      </form>
    </div>
  );
}
