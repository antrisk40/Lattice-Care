import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { gqlRequest, API_URL } from '../../lib/api';
import { StatusPill } from '../ui/StatusPill';
import { Spinner } from '../ui/Spinner';
import { Message } from '../ui/Message';
import { AlertList } from '../shared/AlertList';
import { ArchitectureCard, CreateStaffForm, StaffTable } from './AdminComponents';
import { AdmitPatientForm } from './AdmitPatientForm';
import { PatientTransferReassign } from './PatientTransferReassign';

export function MasterAdminPanel({ token, user }) {
  const [patients, setPatients] = useState([]);
  const [patientLoading, setPatientLoading] = useState(true);
  const [patientErr, setPatientErr] = useState('');
  const [selectedWard, setSelectedWard] = useState('');
  const [msg, setMsg] = useState('');

  const [staffs, setStaffs] = useState([]);
  const [staffLoading, setStaffLoading] = useState(true);

  const [socketState, setSocketState] = useState('Disconnected');
  const [alerts, setAlerts] = useState([]);

  const socket = useMemo(() => {
    const s = io(API_URL, { auth: { token }, transports: ['websocket'] });
    s.on('connect', () => setSocketState('Connected'));
    s.on('connect_error', e => setSocketState('Error: ' + e.message));
    s.on('critical_vitals_alert', p => setAlerts(a => [p, ...a].slice(0, 25)));
    return s;
  }, [token]);

  const loadPatients = async () => {
    setPatientLoading(true); setPatientErr('');
    try {
      const vars = selectedWard ? { wardName: selectedWard } : {};
      const query = selectedWard
        ? `query P($w:String){getPatients(wardName:$w){id mrn firstName lastName ward status assignedDoctorId}}`
        : `query P{getPatients{id mrn firstName lastName ward status assignedDoctorId}}`;
      const data = await gqlRequest(query, vars, token);
      setPatients(data.getPatients || []);
    } catch (e) { setPatientErr(e.message); }
    finally { setPatientLoading(false); }
  };

  const loadStaffs = async () => {
    setStaffLoading(true);
    try {
      const data = await gqlRequest(
        `query{listStaffs{id email role ward isActive createdAt}}`, {}, token
      );
      setStaffs(data.listStaffs || []);
    } catch (e) { /* silent */ }
    finally { setStaffLoading(false); }
  };

  useEffect(() => { loadPatients(); loadStaffs(); }, []);
  useEffect(() => { loadPatients(); }, [selectedWard]);

  const doctors = staffs.filter(s => s.role === 'DOCTOR');

  return (
    <div className="flex flex-col gap-5">

      {/* Row 1: Architecture + Patient table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ArchitectureCard />
        <div className="lg:col-span-2">
          <PatientTransferReassign
            patients={patients}
            doctors={staffs}
            selectedWard={selectedWard}
            onWardChange={setSelectedWard}
            loading={patientLoading}
            onRefresh={loadPatients}
            token={token}
          />
          {patientLoading && <Spinner />}
          {patientErr && <p className="text-xs text-danger mt-2">{patientErr}</p>}
        </div>
      </div>

      {/* Row 2: Staff management — full width */}
      <div className="card">
        <div className="card-header">
          <h3>Staff management</h3>
          <button className="btn btn-ghost btn-sm" onClick={loadStaffs} disabled={staffLoading}>
            {staffLoading ? '…' : 'Refresh'}
          </button>
        </div>
        <div className="flex flex-col gap-4">
          <CreateStaffForm token={token} onCreated={loadStaffs} />
          {staffLoading ? <Spinner /> : (
            <StaffTable staffs={staffs} token={token} onRefresh={loadStaffs} />
          )}
        </div>
      </div>

      {/* Row 3: Admit + Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <AdmitPatientForm token={token} doctors={doctors} onAdmitted={loadPatients} />
        <div className="card">
          <div className="card-header">
            <h3>System alerts</h3>
            <StatusPill state={socketState} />
          </div>
          <AlertList alerts={alerts} />
        </div>
      </div>

    </div>
  );
}
