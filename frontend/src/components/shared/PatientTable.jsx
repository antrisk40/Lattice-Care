import { StatusPill } from '../ui/StatusPill';

const PATIENT_FIELDS = `
  id mrn firstName lastName ward status assignedDoctorId createdAt updatedAt
`;

export { PATIENT_FIELDS };

export function PatientTable({ patients = [], onDischarge, onTransfer, onReassign, doctors = [], showActions = true }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs mt-3">
        <thead>
          <tr>
            <th className="text-left p-2 bg-gray-light text-muted font-semibold uppercase tracking-wide border-b border-border whitespace-nowrap">MRN</th>
            <th className="text-left p-2 bg-gray-light text-muted font-semibold uppercase tracking-wide border-b border-border whitespace-nowrap">Name</th>
            <th className="text-left p-2 bg-gray-light text-muted font-semibold uppercase tracking-wide border-b border-border whitespace-nowrap">Status</th>
            <th className="text-left p-2 bg-gray-light text-muted font-semibold uppercase tracking-wide border-b border-border whitespace-nowrap">Ward</th>
            {showActions && (
              <th className="text-left p-2 bg-gray-light text-muted font-semibold uppercase tracking-wide border-b border-border whitespace-nowrap">Actions</th>
            )}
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
                <td className="p-2 whitespace-nowrap">{p.ward || '—'}</td>
                {showActions && (
                  <td className="p-2 whitespace-nowrap">
                    {onDischarge && p.status !== 'DISCHARGED' && (
                      <button className="btn btn-danger btn-sm mr-1" onClick={() => onDischarge(p.id)}>Discharge</button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
