import bcrypt from 'bcryptjs';
import prisma from '#src/config/db.js';
import { logAudit } from '#src/utils/auditLogger.js';

export async function listStaffs() {
  return prisma.staff.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      role: true,
      ward: true,
      isActive: true,
      createdAt: true,
    },
  });
}

export async function createStaff({ input, actor, ipAddress }) {
  const { email, password, role, ward } = input;

  if (!['DOCTOR', 'NURSE'].includes(role)) {
    throw new Error('role must be DOCTOR or NURSE');
  }

  const existing = await prisma.staff.findUnique({ where: { email } });
  if (existing) throw new Error('Email already registered');

  const passwordHash = await bcrypt.hash(password, 10);

  const staff = await prisma.staff.create({
    data: {
      email,
      passwordHash,
      role,
      ward: ward || null,
      isActive: true,
    },
    select: {
      id: true,
      email: true,
      role: true,
      ward: true,
      isActive: true,
      createdAt: true,
    },
  });

  await logAudit({
    action: 'STAFF_CREATED',
    entity: 'Staff',
    entityId: staff.id,
    actorId: actor?.id ?? null,
    ipAddress,
    details: { email, role, ward },
  });

  return staff;
}

export async function assignWard({ staffId, ward, actor, ipAddress }) {
  const staff = await prisma.staff.findUnique({ where: { id: staffId } });
  if (!staff) throw new Error('Staff not found');

  const updated = await prisma.staff.update({
    where: { id: staffId },
    data: { ward: ward || null },
    select: {
      id: true,
      email: true,
      role: true,
      ward: true,
      isActive: true,
      createdAt: true,
    },
  });

  await logAudit({
    action: 'WARD_REASSIGNED',
    entity: 'Staff',
    entityId: staffId,
    actorId: actor?.id ?? null,
    ipAddress,
    details: { email: staff.email, from: staff.ward, to: ward },
  });

  return updated;
}

export async function toggleActive({ staffId, isActive, actor, ipAddress }) {
  const staff = await prisma.staff.findUnique({ where: { id: staffId } });
  if (!staff) throw new Error('Staff not found');

  const updated = await prisma.staff.update({
    where: { id: staffId },
    data: { isActive },
    select: {
      id: true,
      email: true,
      role: true,
      ward: true,
      isActive: true,
      createdAt: true,
    },
  });

  await logAudit({
    action: isActive ? 'STAFF_ACTIVATED' : 'STAFF_DEACTIVATED',
    entity: 'Staff',
    entityId: staffId,
    actorId: actor?.id ?? null,
    ipAddress,
    details: { email: staff.email },
  });

  return updated;
}
