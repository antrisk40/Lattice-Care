import { useEffect, useState } from 'react';
import { gqlRequest } from '../../lib/api';
import { PatientPicker, VitalsForm } from './NurseComponents';
import { Spinner } from '../ui/Spinner';
import { FieldError } from '../ui/FieldError';

const PATIENT_FIELDS = `id mrn firstName lastName ward status assignedDoctorId`;

export function NursePanel({ token, user }) {
  const [patients, setPatients] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true); setErr('');
    try {
      const data = await gqlRequest(
        `query WardPatients{getPatients{${PATIENT_FIELDS}}}`,
        {}, token
      );
      setPatients(data.getPatients || []);
      if (!selectedId && data.getPatients?.length) setSelectedId(data.getPatients[0].id);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <PatientPicker
        patients={patients}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onRefresh={load}
        loading={loading}
        userWard={user.ward}
      />
      <VitalsForm patientId={selectedId} token={token} />
      {loading && <Spinner />}
      {err && <FieldError msg={err} />}
    </div>
  );
}
