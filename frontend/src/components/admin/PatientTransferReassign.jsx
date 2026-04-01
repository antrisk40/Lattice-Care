import { useState } from 'react';
import { WardTabs } from '../shared/WardTabs';

const GRAPHQL_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/graphql`;

async function gqlRequest(query, variables = {}, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors?.length) throw new Error(body.errors[0].message);
  return body.data;
}

const WARDS = ['ICU_A', 'ICU_B', 'ER', 'SYSTEM'];

export function PatientTransferReassign({
  patients = [],
  doctors = [],
  selectedWard = '',
  onWardChange,
  loading,
  onRefresh,
  token,
}) {
  const [reassignId, setReassignId] = useState(null);
  const [transferId, setTransferId] = useState(null);

  const handleReassign = async (patientId, newDoctorId) => {
    try {
      await gqlRequest(
        `mutation RD($pid:ID!,$i:ReassignPatientInput!){reassignDoctor(patientId:$pid,input:$i){id assignedDoctorId}}`,
        { pid: patientId, i: { assignedDoctorId: newDoctorId || null } },
        token
      );
      setReassignId(null);
      if (onRefresh) onRefresh();
    } catch (err) { alert(err.message); }
  };

  const handleTransfer = async (patientId, newWard) => {
    try {
      await gqlRequest(
        `mutation TP($pid:ID!,$i:TransferPatientInput!){transferPatient(patientId:$pid,input:$i){id ward}}`,
        { pid: patientId, i: { ward: newWard } },
        token
      );
      setTransferId(null);
      if (onRefresh) onRefresh();
    } catch (err) { alert(err.message); }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3>All patients</h3>
        <button className="btn btn-ghost btn-sm" onClick={onRefresh} disabled={loading}>
          {loading ? '…' : 'Refresh'}
        </button>
      </div>
      <WardTabs ward={selectedWard} onChange={onWardChange} />
      {loading ? null : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                {['MRN','Name','Status','Ward','Assigned Doctor','Actions'].map(h => (
                  <th key={h} className="text-left p-2 bg-gray-light text-muted font-semibold uppercase tracking-wide border-b border-border whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {patients.map(p => {
                const doctor = doctors.find(s => s.id === p.assignedDoctorId);
                return (
                  <tr key={p.id} className="border-b border-gray-light hover:bg-gray-light transition-colors">
                    <td className="p-2 whitespace-nowrap"><code>{p.mrn}</code></td>
                    <td className="p-2 whitespace-nowrap">{p.firstName} {p.lastName}</td>
                    <td className="p-2 whitespace-nowrap">
                      <span className={`status-badge ${p.status?.toLowerCase()}`}>{p.status}</span>
                    </td>
                    <td className="p-2 whitespace-nowrap">
                      {transferId === p.id ? (
                        <select
                          className="ward-select"
                          defaultValue={p.ward || ''}
                          onChange={e => handleTransfer(p.id, e.target.value)}
                          onBlur={() => setTransferId(null)}
                          autoFocus
                        >
                          {WARDS.map(w => <option key={w} value={w}>{w}</option>)}
                        </select>
                      ) : (
                        <span
                          className="cursor-pointer underline text-blue-500"
                          onClick={() => setTransferId(p.id)}
                          title="Click to transfer"
                        >
                          {p.ward || '—'}
                        </span>
                      )}
                    </td>
                    <td className="p-2 whitespace-nowrap">
                      {reassignId === p.id ? (
                        <select
                          className="ward-select"
                          defaultValue={p.assignedDoctorId || ''}
                          onChange={e => handleReassign(p.id, e.target.value || null)}
                          onBlur={() => setReassignId(null)}
                          autoFocus
                        >
                          <option value="">— Unassigned —</option>
                          {doctors.filter(s => s.role === 'DOCTOR').map(d => (
                            <option key={d.id} value={d.id}>{d.email} {d.ward ? `(${d.ward})` : ''}</option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className="cursor-pointer underline text-blue-500"
                          onClick={() => setReassignId(p.id)}
                          title="Click to reassign"
                        >
                          {doctor ? doctor.email : '—'}
                        </span>
                      )}
                    </td>
                    <td className="p-2 whitespace-nowrap">
                      <button className="btn btn-ghost btn-sm mr-1" onClick={() => setTransferId(p.id)}>Transfer</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => setReassignId(p.id)}>Reassign</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
