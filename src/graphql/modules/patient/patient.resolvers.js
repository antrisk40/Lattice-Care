import { GraphQLError } from 'graphql';

import { admitPatient, dischargePatient, listMyPatients, listPatients, reassignDoctor, transferPatient } from '#src/graphql/modules/patient/patient.service.js';
import { logAudit } from '#src/utils/auditLogger.js';

const patientResolvers = {
  Query: {
    myPatients: async (_, __, { user, req }) => {
      if (!user) {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          entity: 'Patient',
          actorId: null,
          ipAddress: req?.ip,
          details: { reason: 'Missing access token', action: 'myPatients' },
        });
        throw new GraphQLError('Unauthorized', {
          extensions: { code: 'UNAUTHORIZED' },
        });
      }
      return listMyPatients({ actor: user });
    },
    getPatients: async (_, { wardName }, { user, req }) => {
      if (!user) {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          entity: 'Patient',
          actorId: null,
          ipAddress: req?.ip,
          details: { reason: 'Missing access token', action: 'getPatients' },
        });
        throw new GraphQLError('Unauthorized', {
          extensions: { code: 'UNAUTHORIZED' },
        });
      }

      // Nurse cannot query across arbitrary wards.
      if (user.role === 'NURSE' && wardName && wardName !== user.ward) {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          entity: 'Patient',
          actorId: user.id,
          ipAddress: req?.ip,
          details: {
            reason: 'Cross-ward query blocked',
            role: user.role,
            userWard: user.ward,
            requestedWard: wardName,
          },
        });
        throw new GraphQLError('Forbidden: nurses can only view their own ward', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      return listPatients({ actor: user, wardName });
    },
  },
  Mutation: {
    admitPatient: async (_, { input }, { user, req }) => {
      if (!user) {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          entity: 'Patient',
          actorId: null,
          ipAddress: req?.ip,
          details: { reason: 'Missing access token', action: 'admitPatient' },
        });
        throw new GraphQLError('Unauthorized', {
          extensions: { code: 'UNAUTHORIZED' },
        });
      }

      // Admit is a privileged action: doctors and super admins only
      if (user.role !== 'DOCTOR' && user.role !== 'SUPER_ADMIN') {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          entity: 'Patient',
          actorId: user.id,
          ipAddress: req?.ip,
          details: { reason: 'Role not permitted', role: user.role, action: 'admitPatient' },
        });
        throw new GraphQLError('Forbidden', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      return admitPatient({ input, actor: user, ipAddress: req?.ip });
    },
    dischargePatient: async (_, { patientId }, { user, req }) => {
      if (!user) {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          entity: 'Patient',
          entityId: patientId,
          actorId: null,
          ipAddress: req?.ip,
          details: { reason: 'Missing access token' },
        });
        throw new GraphQLError('Unauthorized', {
          extensions: { code: 'UNAUTHORIZED' },
        });
      }

      // RBAC Guardrail: only DOCTOR (or SUPER_ADMIN) can discharge
      if (user.role !== 'DOCTOR' && user.role !== 'SUPER_ADMIN') {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          entity: 'Patient',
          entityId: patientId,
          actorId: user.id,
          ipAddress: req?.ip,
          details: { reason: 'Role not permitted', role: user.role, action: 'dischargePatient' },
        });
        throw new GraphQLError('Forbidden', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      try {
        return dischargePatient({ patientId, actor: user, ipAddress: req?.ip });
      } catch (error) {
        if (error?.message?.startsWith('Forbidden')) {
          await logAudit({
            action: 'UNAUTHORIZED_ACCESS',
            entity: 'Patient',
            entityId: patientId,
            actorId: user.id,
            ipAddress: req?.ip,
            details: {
              reason: 'Cross-ward discharge blocked',
              role: user.role,
              ward: user.ward,
              action: 'dischargePatient',
            },
          });
          throw new GraphQLError(error.message, {
            extensions: { code: 'FORBIDDEN' },
          });
        }
        throw error;
      }
    },
    reassignDoctor: async (_, { patientId, input }, { user, req }) => {
      if (!user || user.role !== 'SUPER_ADMIN') {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          entity: 'Patient',
          entityId: patientId,
          actorId: user?.id ?? null,
          ipAddress: req?.ip,
          details: { reason: 'SUPER_ADMIN required', role: user?.role, action: 'reassignDoctor' },
        });
        throw new GraphQLError('Forbidden', {
          extensions: { code: 'FORBIDDEN' },
        });
      }
      return reassignDoctor({ patientId, input, actor: user, ipAddress: req?.ip });
    },
    transferPatient: async (_, { patientId, input }, { user, req }) => {
      if (!user || user.role !== 'SUPER_ADMIN') {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          entity: 'Patient',
          entityId: patientId,
          actorId: user?.id ?? null,
          ipAddress: req?.ip,
          details: { reason: 'SUPER_ADMIN required', role: user?.role, action: 'transferPatient' },
        });
        throw new GraphQLError('Forbidden', {
          extensions: { code: 'FORBIDDEN' },
        });
      }
      return transferPatient({ patientId, input, actor: user, ipAddress: req?.ip });
    },
  },
};

export default patientResolvers;

