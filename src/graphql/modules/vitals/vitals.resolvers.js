import { GraphQLError } from 'graphql';

import { addVitals } from '#src/graphql/modules/vitals/vitals.service.js';
import { logAudit } from '#src/utils/auditLogger.js';

const vitalsResolvers = {
  Mutation: {
    addVitals: async (_, args, { user, req }) => {
      if (!user) {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          entity: 'VitalsRecord',
          actorId: null,
          ipAddress: req?.ip,
          details: { reason: 'Missing access token', action: 'addVitals' },
        });
        throw new GraphQLError('Unauthorized', {
          extensions: { code: 'UNAUTHORIZED' },
        });
      }

      try {
        // Ward and assignment scope is enforced inside service layer.
        return addVitals({
          ...args,
          actor: user,
          recordedById: user.id,
          ipAddress: req?.ip,
        });
      } catch (error) {
        if (error?.message?.startsWith('Forbidden')) {
          await logAudit({
            action: 'UNAUTHORIZED_ACCESS',
            entity: 'VitalsRecord',
            actorId: user.id,
            ipAddress: req?.ip,
            details: {
              reason: 'Cross-ward write blocked',
              role: user.role,
              ward: user.ward,
              action: 'addVitals',
              patientId: args.patientId,
            },
          });
          throw new GraphQLError(error.message, {
            extensions: { code: 'FORBIDDEN' },
          });
        }
        throw error;
      }
    },
  },
};

export default vitalsResolvers;

