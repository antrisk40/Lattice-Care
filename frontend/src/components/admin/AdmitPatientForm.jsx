import { useState } from 'react';
import { FieldError } from '../ui/FieldError';
import { Message } from '../ui/Message';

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

export function AdmitPatientForm({ token, doctors = [], onAdmitted }) {
  const [form, setForm] = useState({ mrn: '', firstName: '', lastName: '', ward: 'ICU_A', doctorId: '' });
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const submit = async e => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      const data = await gqlRequest(
        `mutation A($i:AdmitPatientInput!){admitPatient(input:$i){id mrn ward}}`,
        {
          i: {
            mrn: form.mrn,
            firstName: form.firstName,
            lastName: form.lastName,
            ward: form.ward || undefined,
            ...(form.doctorId ? { assignedDoctorId: form.doctorId } : {}),
          },
        },
        token
      );
      setMsg(`Admitted ${form.mrn} in ${data.admitPatient.ward}`);
      setForm({ mrn: '', firstName: '', lastName: '', ward: 'ICU_A', doctorId: '' });
      if (onAdmitted) onAdmitted();
    } catch (err) { setErr(err.message); }
  };

  return (
    <div className="card">
      <div className="card-header"><h3>Admit patient</h3></div>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input
          placeholder="MRN *"
          className="w-full p-2.5 border border-border rounded-lg text-sm bg-surface focus:border-primary focus:outline-none"
          value={form.mrn} onChange={e => setForm(f => ({ ...f, mrn: e.target.value }))} required
        />
        <input
          placeholder="First name *"
          className="w-full p-2.5 border border-border rounded-lg text-sm bg-surface focus:border-primary focus:outline-none"
          value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} required
        />
        <input
          placeholder="Last name *"
          className="w-full p-2.5 border border-border rounded-lg text-sm bg-surface focus:border-primary focus:outline-none"
          value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} required
        />
        <select
          className="w-full p-2.5 border border-border rounded-lg text-sm bg-surface focus:border-primary focus:outline-none"
          value={form.ward} onChange={e => setForm(f => ({ ...f, ward: e.target.value }))}
        >
          {WARDS.map(w => <option key={w} value={w}>{w}</option>)}
        </select>
        <select
          className="w-full p-2.5 border border-border rounded-lg text-sm bg-surface focus:border-primary focus:outline-none"
          value={form.doctorId} onChange={e => setForm(f => ({ ...f, doctorId: e.target.value }))}
        >
          <option value="">— No assigned doctor —</option>
          {doctors.map(d => (
            <option key={d.id} value={d.id}>{d.email} {d.ward ? `(${d.ward})` : ''}</option>
          ))}
        </select>
        <button type="submit" className="btn btn-primary mt-1">Admit</button>
        <FieldError msg={err} />
        {msg && <Message>{msg}</Message>}
      </form>
    </div>
  );
}
