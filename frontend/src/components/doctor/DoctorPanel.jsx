import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { gqlRequest, API_URL } from '../../lib/api';
import { StatusPill } from '../ui/StatusPill';
import { Spinner } from '../ui/Spinner';
import { FieldError } from '../ui/FieldError';
import { Message } from '../ui/Message';
import { AlertList } from '../shared/AlertList';

const PATIENT_FIELDS = `id mrn firstName lastName ward status assignedDoctorId`;

export function DoctorPanel({ token, user }) {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [socketState, setSocketState] = useState('Disconnected');
  const [alerts, setAlerts] = useState([]);
  const [admit, setAdmit] = useState({ mrn: '', firstName: '', lastName: '', ward: '' });
  const [admitErr, setAdmitErr] = useState('');
  const [admitMsg, setAdmitMsg] = useState('');

  const socket = useMemo(() => {
    const s = io(API_URL, { auth: { token }, transports: ['websocket'] });
    s.on('connect', () => setSocketState('Connected'));
    s.on('connect_error', e => setSocketState('Error: ' + e.message));
    s.on('critical_vitals_alert', p => setAlerts(a => [p, ...a].slice(0, 15)));
    return s;
  }, [token]);

  const load = async () => {
    setLoading(true); setErr('');
    try {
      const data = await gqlRequest(`query P{myPatients{${PATIENT_FIELDS}}}`, {}, token);
      setPatients(data.myPatients || []);
    } catch (e) {
      if (e.message?.includes('myPatients')) {
        try {
          const f = await gqlRequest(`query P{getPatients{${PATIENT_FIELDS}}}`, {}, token);
          setPatients(f.getPatients || []);
        } catch (fe) { setErr(fe.message); }
      } else { setErr(e.message); }
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleAdmit = async e => {
    e.preventDefault();
    setAdmitErr(''); setAdmitMsg('');
    const wardVal = admit.ward.trim() || user.ward || undefined;
    try {
      const data = await gqlRequest(
        `mutation A($i:AdmitPatientInput!){admitPatient(input:$i){id mrn ward status}}`,
        { i: { mrn: admit.mrn, firstName: admit.firstName, lastName: admit.lastName, ...(wardVal ? { ward: wardVal } : {}), assignedDoctorId: user.id } },
        token
      );
      setAdmitMsg(`Admitted ${data.admitPatient.mrn} → ${data.admitPatient.status}`);
      setAdmit({ mrn: '', firstName: '', lastName: '', ward: '' });
      await load();
    } catch (e) { setAdmitErr(e.message); }
  };

  const discharge = async pid => {
    setMsg('');
    try {
      await gqlRequest(`mutation D($id:ID!){dischargePatient(patientId:$id){id status}}`, { id: pid }, token);
      setMsg(`Discharged ${pid}`);
      await load();
    } catch (e) { setMsg(`Error: ${e.message}`); }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* My patients */}
      <div className="card md:col-span-2">
        <div className="card-header">
          <h3>My patients</h3>
          <button className="btn btn-ghost btn-sm" onClick={load} disabled={loading}>{loading ? '…' : 'Refresh'}</button>
        </div>
        {loading ? <Spinner /> : err ? <FieldError msg={err} /> : patients.length === 0 ? (
          <p className="text-muted text-sm py-3">No assigned patients.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs mt-3">
              <thead>
                <tr>
                  {['MRN','Name','Status','Ward',''].map(h => (
                    <th key={h} className="text-left p-2 bg-gray-light text-muted font-semibold uppercase tracking-wide border-b border-border whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {patients.map(p => (
                  <tr key={p.id} className="border-b border-gray-light hover:bg-gray-light transition-colors">
                    <td className="p-2"><code>{p.mrn}</code></td>
                    <td className="p-2">{p.firstName} {p.lastName}</td>
                    <td className="p-2"><span className={`status-badge ${p.status?.toLowerCase()}`}>{p.status}</span></td>
                    <td className="p-2">{p.ward || '—'}</td>
                    <td className="p-2">
                      {p.status !== 'DISCHARGED' && (
                        <button className="btn btn-danger btn-sm" onClick={() => discharge(p.id)}>Discharge</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Message>{msg}</Message>
      </div>

      {/* Admit */}
      <div className="card">
        <div className="card-header">
          <h3>Admit patient</h3>
          <StatusPill state={socketState} />
        </div>
        <form onSubmit={handleAdmit} className="flex flex-col gap-3">
          <input placeholder="MRN *" className="w-full p-2.5 border border-border rounded-lg text-sm bg-surface focus:border-primary focus:outline-none"
            value={admit.mrn} onChange={e => setAdmit(a => ({ ...a, mrn: e.target.value }))} required />
          <input placeholder="First name *" className="w-full p-2.5 border border-border rounded-lg text-sm bg-surface focus:border-primary focus:outline-none"
            value={admit.firstName} onChange={e => setAdmit(a => ({ ...a, firstName: e.target.value }))} required />
          <input placeholder="Last name *" className="w-full p-2.5 border border-border rounded-lg text-sm bg-surface focus:border-primary focus:outline-none"
            value={admit.lastName} onChange={e => setAdmit(a => ({ ...a, lastName: e.target.value }))} required />
          <input placeholder={`Ward (default: ${user.ward || 'your ward'})`}
            className="w-full p-2.5 border border-border rounded-lg text-sm bg-surface focus:border-primary focus:outline-none"
            value={admit.ward} onChange={e => setAdmit(a => ({ ...a, ward: e.target.value }))} />
          <button type="submit" className="btn btn-primary mt-1">Admit</button>
          <FieldError msg={admitErr} />
          <Message>{admitMsg}</Message>
        </form>
      </div>

      {/* Live alerts */}
      <div className="card">
        <div className="card-header">
          <h3>Live alerts</h3>
          <StatusPill state={socketState} />
        </div>
        <AlertList alerts={alerts} />
      </div>
    </div>
  );
}
