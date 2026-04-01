import prisma from '#src/config/db.js';
import { logAudit } from '#src/utils/auditLogger.js';

export async function admitPatient({ input, actor, ipAddress }) {
  if (input.assignedDoctorId) {
    const doctor = await prisma.staff.findUnique({
      where: { id: input.assignedDoctorId },
      select: { role: true },
    });

    if (!doctor) {
      throw new Error('Assigned doctor not found');
    }

    if (doctor.role !== 'DOCTOR') {
      throw new Error('Assigned staff member must have the DOCTOR role');
    }
  }

  const created = await prisma.patient.create({
    data: {
      mrn: input.mrn,
      firstName: input.firstName,
      lastName: input.lastName,
      ward: input.ward ?? actor?.ward ?? null,
      assignedDoctorId: input.assignedDoctorId || null,
      status: 'OBSERVATION',
    },
  });

  await logAudit({
    action: 'PATIENT_ADMITTED',
    entity: 'Patient',
    entityId: created.id,
    actorId: actor?.id ?? null,
    ipAddress,
    details: { mrn: created.mrn, assignedDoctorId: created.assignedDoctorId },
  });

  return created;
}

export async function listPatients({ actor, wardName }) {
  if (!actor) throw new Error('Unauthorized');

  // Super admin can see all and optionally filter by ward.
  if (actor.role === 'SUPER_ADMIN') {
    return prisma.patient.findMany({
      where: wardName ? { ward: wardName } : undefined,
      orderBy: { updatedAt: 'desc' },
    });
  }

  // Doctor sees assigned patients; can optionally narrow to a ward.
  if (actor.role === 'DOCTOR') {
    const where = { assignedDoctorId: actor.id, status: { not: 'DISCHARGED' } };
    if (wardName) where.ward = wardName;

    return prisma.patient.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
    });
  }

  // Nurse is always scoped to own ward, ignoring custom ward override.
  if (actor.role === 'NURSE') {
    if (!actor.ward) return [];
    return prisma.patient.findMany({
      where: { ward: actor.ward, status: { not: 'DISCHARGED' } },
      orderBy: { updatedAt: 'desc' },
    });
  }

  return [];
}

export async function listMyPatients({ actor }) {
  return listPatients({ actor });
}

export async function dischargePatient({ patientId, actor, ipAddress }) {
  const existing = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!existing) throw new Error('Patient not found');

  // Ward-aware discharge guard (RBAC already handled in resolver)
  if (actor?.role === 'DOCTOR') {
    const canAccessAssigned = existing.assignedDoctorId === actor.id;
    const canAccessWard = !!actor.ward && actor.ward === existing.ward;
    if (!canAccessAssigned && !canAccessWard) {
      throw new Error('Forbidden: cross-ward access denied');
    }
  }

  const updated = await prisma.patient.update({
    where: { id: patientId },
    data: { status: 'DISCHARGED' },
  });

  await logAudit({
    action: 'PATIENT_DISCHARGED',
    entity: 'Patient',
    entityId: patientId,
    actorId: actor?.id ?? null,
    ipAddress,
    details: { before: { status: existing.status }, after: { status: updated.status } },
  });

  return updated;
}

export async function reassignDoctor({ patientId, input, actor, ipAddress }) {
  const existing = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!existing) throw new Error('Patient not found');

  if (input.assignedDoctorId) {
    const doctor = await prisma.staff.findUnique({
      where: { id: input.assignedDoctorId },
      select: { id: true, role: true, ward: true },
    });
    if (!doctor) throw new Error('Doctor not found');
    if (doctor.role !== 'DOCTOR') throw new Error('Assigned staff must be a DOCTOR');
  }

  const updated = await prisma.patient.update({
    where: { id: patientId },
    data: { assignedDoctorId: input.assignedDoctorId || null },
  });

  await logAudit({
    action: 'PATIENT_REASSIGNED',
    entity: 'Patient',
    entityId: patientId,
    actorId: actor?.id ?? null,
    ipAddress,
    details: {
      before: { assignedDoctorId: existing.assignedDoctorId },
      after: { assignedDoctorId: updated.assignedDoctorId },
    },
  });

  return updated;
}

export async function transferPatient({ patientId, input, actor, ipAddress }) {
  const existing = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!existing) throw new Error('Patient not found');

  const updated = await prisma.patient.update({
    where: { id: patientId },
    data: { ward: input.ward },
  });

  await logAudit({
    action: 'PATIENT_TRANSFERRED',
    entity: 'Patient',
    entityId: patientId,
    actorId: actor?.id ?? null,
    ipAddress,
    details: {
      before: { ward: existing.ward },
      after: { ward: updated.ward },
    },
  });

  return updated;
}

