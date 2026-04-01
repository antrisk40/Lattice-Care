import express from 'express';
import { verifyRefreshToken, generateAccessToken, verifyAccessToken } from '#src/config/jwt.js';
import redis from '#src/config/redis.js';
import prisma from '#src/config/db.js';
import { logAudit } from '#src/utils/auditLogger.js';

const router = express.Router();

router.post('/refresh', async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ error: 'No refresh token provided' });
  }

  try {
    // 1. Check if token is blacklisted in Redis
    const isBlacklisted = await redis.get(`blacklist_${refreshToken}`);
    if (isBlacklisted) {
      return res.status(403).json({ error: 'Token is invalid/blacklisted' });
    }

    // 2. Verify token
    const decoded = verifyRefreshToken(refreshToken);
    const { id } = decoded;

    const staff = await prisma.staff.findUnique({
      where: { id },
      select: { id: true, email: true, role: true, ward: true, isActive: true },
    });

    if (!staff?.isActive) {
      return res.status(403).json({ error: 'Account inactive or revoked' });
    }

    // 3. Issue new access token (role from DB, not only JWT)
    const newAccessToken = generateAccessToken(staff.id, staff.role);

    return res.status(200).json({
      accessToken: newAccessToken,
      user: {
        id: staff.id,
        email: staff.email,
        role: staff.role,
        ward: staff.ward,
        isActive: staff.isActive,
      },
    });
  } catch (error) {
    res.status(403).json({ error: 'Invalid or expired refresh token' });
  }
});

router.post('/logout', async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  const authHeader = req.headers.authorization || '';
  const accessToken = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;

  if (refreshToken) {
    try {
      // Decode token to get expiration for precise TTL blacklisting
      const decoded = verifyRefreshToken(refreshToken);
      const currentTime = Math.floor(Date.now() / 1000);
      const expiresIn = decoded.exp - currentTime;

      // 1. Audit Log for Logout
      await logAudit({
        action: 'SYSTEM_LOGOUT',
        entity: 'Staff',
        entityId: decoded.id,
        actorId: decoded.id,
        ipAddress: req.ip,
        details: { reason: 'User logout' },
      });

      // 2. Blacklist token in Redis if it hasn't expired
      if (expiresIn > 0) {
        await redis.setex(`blacklist_${refreshToken}`, expiresIn, 'blacklisted');
      }
    } catch (err) {
      console.error('Logout error verifying token', err.message);
    }
  }

  // Optional but recommended: blacklist the access token too (short TTL)
  if (accessToken) {
    try {
      const decodedAccess = verifyAccessToken(accessToken);
      const currentTime = Math.floor(Date.now() / 1000);
      const expiresIn = decodedAccess.exp - currentTime;
      if (expiresIn > 0) {
        await redis.setex(`blacklist_access_${accessToken}`, expiresIn, 'blacklisted');
      }
    } catch {
      // ignore invalid/expired access token
    }
  }

  // Clear HTTPOnly cookie
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });

  return res.status(200).json({ message: 'Logged out successfully' });
});

export default router;
