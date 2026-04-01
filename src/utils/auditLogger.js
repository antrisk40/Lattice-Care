import prisma from '#src/config/db.js';

/**
 * Modular Audit Logger for lattice-care
 * Centralizes all compliance-level logging.
 */
export const logAudit = async ({
  action,
  entity,
  entityId = null,
  actorId = null,
  ipAddress = 'unknown',
  details = {},
}) => {
  try {
    const log = await prisma.auditLog.create({
      data: {
        action,
        entity,
        entityId,
        actorId,
        ipAddress,
        details,
      },
    });
    return log;
  } catch (error) {
    // We log but don't throw to prevent crashing the main request if logging fails
    console.error(`[AuditLogger Error] Failed to log action ${action}:`, error.message);
  }
};
