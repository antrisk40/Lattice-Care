import { verifyAccessToken } from '#src/config/jwt.js';
import prisma from '#src/config/db.js';
import redis from '#src/config/redis.js';
import { logAudit } from '#src/utils/auditLogger.js';

export async function buildContext({ req, res }) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;

  let user = null;
  if (token) {
    const isBlacklisted = await redis.get(`blacklist_access_${token}`);
    if (isBlacklisted) {
      await logAudit({
        action: 'UNAUTHORIZED_ACCESS',
        entity: 'Staff',
        actorId: null,
        ipAddress: req.ip,
        details: { reason: 'Blacklisted access token' },
      });
    } else {
      try {
        const decoded = verifyAccessToken(token);
        const staff = await prisma.staff.findUnique({
          where: { id: decoded.id },
          select: { id: true, email: true, role: true, ward: true, isActive: true },
        });
        if (staff?.isActive) user = staff;
      } catch {
        // ignore invalid/expired access token (anonymous context)
      }
    }
  }

  return { req, res, user, accessToken: token };
}

