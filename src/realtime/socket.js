import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { verifyAccessToken } from '#src/config/jwt.js';
import prisma from '#src/config/db.js';
import redis from '#src/config/redis.js';
import { logAudit } from '#src/utils/auditLogger.js';
import { createRedisPubSubClients } from '#src/config/redisPubSub.js';

let io;

export function initSocket(httpServer, { corsOrigin } = {}) {
  io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      credentials: true,
    },
  });

  // Multi-instance broadcast (Docker scale): Redis adapter
  // Falls back to in-memory adapter if Redis isn't reachable.
  createRedisPubSubClients()
    .then(({ pubClient, subClient }) => {
      io.adapter(createAdapter(pubClient, subClient));
    })
    .catch((err) => {
      console.warn('Socket.io Redis adapter disabled:', err?.message || err);
    });

  io.use(async (socket, next) => {
    try {
      const raw =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization ||
        '';
      const token = raw.startsWith('Bearer ') ? raw.slice('Bearer '.length) : raw;

      if (!token) {
        return next(new Error('Unauthorized'));
      }

      const isBlacklisted = await redis.get(`blacklist_access_${token}`);
      if (isBlacklisted) {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          entity: 'Staff',
          actorId: null,
          ipAddress: socket.handshake.address,
          details: { reason: 'Blacklisted access token (socket)' },
        });
        return next(new Error('Unauthorized'));
      }

      const decoded = verifyAccessToken(token);
      const staff = await prisma.staff.findUnique({
        where: { id: decoded.id },
        select: { id: true, email: true, role: true, ward: true, isActive: true },
      });
      if (!staff?.isActive) return next(new Error('Unauthorized'));

      socket.data.user = staff;
      socket.data.accessToken = token;
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    // Only authenticated staff reach here due to middleware above
    socket.join(`staff:${socket.data.user.id}`);
    socket.join(`role:${socket.data.user.role}`);
    if (socket.data.user.ward) {
      socket.join(`ward:${socket.data.user.ward}`);
    }
  });

  return io;
}

export function getIO() {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}

