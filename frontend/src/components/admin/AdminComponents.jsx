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

// ── Architecture card ──────────────────────────────────────────────────────────

const ARCH_DATA = [
  ['Database', 'PostgreSQL + Prisma\nRelational schema, enums, indexes'],
  ['API', 'Feature-based GraphQL\nTyped schema, self-documenting'],
  ['Security', 'JWT access (15m)\nHttpOnly refresh cookie\nRedis token blacklist\nRBAC + ward isolation'],
  ['Real-time', 'Socket.io + Redis adapter\nRooms: ward/*, staff/*, role/*'],
  ['Audit', 'Immutable AuditLog\nJSONB state-delta details'],
  ['Ops', 'Docker Compose\nAPI + Postgres + Redis\nPersistent volumes'],
];

export function ArchitectureCard() {
  return (
    <div className="card">
      <div className="card-header"><h3>Architecture</h3></div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {ARCH_DATA.map(([title, desc]) => (
          <div key={title} className="bg-gray-light border border-border rounded-lg p-3.5">
            <strong className="block text-xs text-primary mb-2">{title}</strong>
            <pre className="text-xs text-muted whitespace-pre-wrap leading-relaxed">{desc}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Create staff form ─────────────────────────────────────────────────────────

export function CreateStaffForm({ token, onCreated }) {
  const [form, setForm] = useState({ email: '', password: '', role: 'NURSE', ward: 'ICU_A' });
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const submit = async e => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      await gqlRequest(
        `mutation CS($i:CreateStaffInput!){createStaff(input:$i){id email role ward isActive}}`,
        { i: form }, token
      );
      setMsg(`Created ${form.role} ${form.email}`);
      setForm({ email: '', password: '', role: 'NURSE', ward: 'ICU_A' });
      if (onCreated) onCreated();
    } catch (err) { setErr(err.message); }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2.5">
      <p className="text-xs font-bold uppercase tracking-widest text-muted">Create staff</p>
      <div className="flex gap-2 items-center flex-wrap">
        <input
          type="email" placeholder="Email *"
          className="flex-1 min-w-0 text-sm border border-border rounded-lg p-2.5 bg-surface focus:border-primary focus:outline-none"
          value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required
        />
        <input
          type="password" placeholder="Password *"
          className="flex-1 min-w-0 text-sm border border-border rounded-lg p-2.5 bg-surface focus:border-primary focus:outline-none"
          value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required
        />
        <select
          className="text-sm border border-border rounded-lg p-2.5 bg-surface focus:border-primary focus:outline-none"
          value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
        >
          <option value="NURSE">Nurse</option>
          <option value="DOCTOR">Doctor</option>
        </select>
        <select
          className="text-sm border border-border rounded-lg p-2.5 bg-surface focus:border-primary focus:outline-none"
          value={form.ward} onChange={e => setForm(f => ({ ...f, ward: e.target.value }))}
        >
          {['ICU_A','ICU_B','ER','SYSTEM'].map(w => <option key={w} value={w}>{w}</option>)}
        </select>
        <button type="submit" className="btn btn-primary btn-sm whitespace-nowrap">Create</button>
      </div>
      <FieldError msg={err} />
      {msg && <Message>{msg}</Message>}
    </form>
  );
}

// ── Staff table ───────────────────────────────────────────────────────────────

function RoleBadge({ role }) {
  const cls = role === 'SUPER_ADMIN' ? 'pill-red' : role === 'DOCTOR' ? 'pill-blue' : 'pill-green';
  return <span className={`pill ${cls}`}>{role}</span>;
}

export function StaffTable({ staffs = [], token, onRefresh }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handleAssignWard = async (staffId, newWard) => {
    try {
      await gqlRequest(`mutation AW($id:ID!,$w:String!){assignWard(staffId:$id,ward:$w){id ward}}`, { id: staffId, w: newWard }, token);
      if (onRefresh) onRefresh();
    } catch (err) { alert(err.message); }
  };

  const handleToggleActive = async (staffId, currentActive) => {
    try {
      await gqlRequest(
        `mutation TA($id:ID!,$a:Boolean!){toggleActive(staffId:$id,isActive:$a){id isActive}}`,
        { id: staffId, a: !currentActive }, token
      );
      if (onRefresh) onRefresh();
    } catch (err) { alert(err.message); }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs mt-3">
        <thead>
          <tr>
            {['Email','Role','Ward','Active','Actions'].map(h => (
              <th key={h} className="text-left p-2 bg-gray-light text-muted font-semibold uppercase tracking-wide border-b border-border whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {staffs.map(s => (
            <tr key={s.id} className="border-b border-gray-light hover:bg-gray-light transition-colors">
              <td className="p-2 whitespace-nowrap"><code className="text-xs">{s.email}</code></td>
              <td className="p-2 whitespace-nowrap"><RoleBadge role={s.role} /></td>
              <td className="p-2 whitespace-nowrap">
                <select
                  className="ward-select"
                  value={s.ward || ''}
                  onChange={e => handleAssignWard(s.id, e.target.value)}
                  disabled={s.role === 'SUPER_ADMIN'}
                >
                  <option value="">—</option>
                  {['ICU_A','ICU_B','ER','SYSTEM'].map(w => <option key={w} value={w}>{w}</option>)}
                </select>
              </td>
              <td className="p-2 whitespace-nowrap">
                <span className={`pill ${s.isActive ? 'pill-green' : 'pill-gray'}`}>
                  {s.isActive ? 'Active' : 'Inactive'}
                </span>
              </td>
              <td className="p-2 whitespace-nowrap">
                {s.role !== 'SUPER_ADMIN' && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleToggleActive(s.id, s.isActive)}
                  >
                    {s.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {err && <FieldError msg={err} />}
    </div>
  );
}
