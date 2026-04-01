import bcrypt from 'bcryptjs';
import prisma from '#src/config/db.js';
import { generateAccessToken, generateRefreshToken } from '#src/config/jwt.js';
import { logAudit } from '#src/utils/auditLogger.js';

export async function loginWithPassword({ email, password, ipAddress }) {
  const staff = await prisma.staff.findUnique({ where: { email } });
  if (!staff || !staff.isActive) {
    await logAudit({
      action: 'UNAUTHORIZED_ACCESS',
      entity: 'Staff',
      entityId: staff?.id ?? null,
      actorId: staff?.id ?? null,
      ipAddress,
      details: { reason: 'Failed login', email },
    });
    throw new Error('Invalid credentials or account inactive');
  }

  const isValid = await bcrypt.compare(password, staff.passwordHash);
  if (!isValid) {
    await logAudit({
      action: 'UNAUTHORIZED_ACCESS',
      entity: 'Staff',
      entityId: staff.id,
      actorId: staff.id,
      ipAddress,
      details: { reason: 'Failed login', email },
    });
    throw new Error('Invalid credentials');
  }

  const accessToken = generateAccessToken(staff.id, staff.role);
  const refreshToken = generateRefreshToken(staff.id, staff.role);

  await logAudit({
    action: 'SYSTEM_LOGIN',
    entity: 'Staff',
    entityId: staff.id,
    actorId: staff.id,
    ipAddress,
    details: { email: staff.email, role: staff.role },
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: staff.id,
      email: staff.email,
      role: staff.role,
      ward: staff.ward,
      isActive: staff.isActive,
    },
  };
}

