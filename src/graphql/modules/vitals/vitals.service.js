import prisma from '#src/config/db.js';
import { getIO } from '#src/realtime/socket.js';
import { logAudit } from '#src/utils/auditLogger.js';

export async function addVitals({
  patientId,
  heartRate,
  systolicBP,
  diastolicBP,
  oxygenSpO2,
  actor,
  recordedById,
  ipAddress,
}) {
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: { id: true, mrn: true, firstName: true, ward: true, assignedDoctorId: true, status: true },
  });
  if (!patient) throw new Error('Patient not found');

  // Discharged patients cannot receive new vitals.
  if (patient.status === 'DISCHARGED') {
    throw new Error('Cannot log vitals for a discharged patient');
  }

  // Enforce ward-aware access at data-query/service level
  if (actor?.role === 'NURSE') {
    if (!actor.ward || actor.ward !== patient.ward) {
      throw new Error('Forbidden: cross-ward access denied');
    }
  }
  if (actor?.role === 'DOCTOR') {
    const canAccessAssigned = patient.assignedDoctorId === actor.id;
    const canAccessWard = !!actor.ward && actor.ward === patient.ward;
    if (!canAccessAssigned && !canAccessWard) {
      throw new Error('Forbidden: cross-ward access denied');
    }
  }

  const record = await prisma.vitalsRecord.create({
    data: {
      patientId,
      heartRate,
      systolicBP,
      diastolicBP,
      oxygenSpO2,
      recordedById,
    },
  });

  await logAudit({
    action: 'VITALS_UPDATED',
    entity: 'VitalsRecord',
    entityId: record.id,
    actorId: recordedById,
    ipAddress,
    details: {
      patientId,
      heartRate,
      systolicBP,
      diastolicBP,
      oxygenSpO2,
    },
  });

  const io = getIO();
  const payload = {
    patientId,
    mrn: patient.mrn,
    patientName: patient.firstName,
    ward: patient.ward,
    vitalsRecordId: record.id,
    heartRate,
    systolicBP,
    diastolicBP,
    oxygenSpO2,
    recordedAt: record.recordedAt,
    recordedBy: actor.email,
  };

  // 1. Emit directly to the assigned doctor.
  if (patient.assignedDoctorId) {
    io.to(`staff:${patient.assignedDoctorId}`).emit('critical_vitals_alert', payload);
  }

  // 2. Super admins always see all alerts.
  io.to('role:SUPER_ADMIN').emit('critical_vitals_alert', payload);

  // NOTE: We intentionally do NOT broadcast to role:DOCTOR as a fallback —
  // that would leak alerts to doctors in OTHER wards.

  return record;
}

