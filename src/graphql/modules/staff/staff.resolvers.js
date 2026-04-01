import { GraphQLError } from 'graphql';
import { listStaffs, createStaff, assignWard, toggleActive } from '#src/graphql/modules/staff/staff.service.js';
import { logAudit } from '#src/utils/auditLogger.js';

const staffResolvers = {
  Query: {
    listStaffs: async (_, __, { user, req }) => {
      if (!user) {
        throw new GraphQLError('Unauthorized', { extensions: { code: 'UNAUTHORIZED' } });
      }
      if (user.role !== 'SUPER_ADMIN') {
        throw new GraphQLError('Forbidden', { extensions: { code: 'FORBIDDEN' } });
      }
      return listStaffs();
    },
  },

  Mutation: {
    createStaff: async (_, { input }, { user, req }) => {
      if (!user) {
        throw new GraphQLError('Unauthorized', { extensions: { code: 'UNAUTHORIZED' } });
      }
      if (user.role !== 'SUPER_ADMIN') {
        throw new GraphQLError('Forbidden', { extensions: { code: 'FORBIDDEN' } });
      }
      try {
        return await createStaff({ input, actor: user, ipAddress: req?.ip });
      } catch (err) {
        throw new GraphQLError(err.message, { extensions: { code: 'BAD_USER_INPUT' } });
      }
    },

    assignWard: async (_, { staffId, ward }, { user, req }) => {
      if (!user) {
        throw new GraphQLError('Unauthorized', { extensions: { code: 'UNAUTHORIZED' } });
      }
      if (user.role !== 'SUPER_ADMIN') {
        throw new GraphQLError('Forbidden', { extensions: { code: 'FORBIDDEN' } });
      }
      try {
        return await assignWard({ staffId, ward, actor: user, ipAddress: req?.ip });
      } catch (err) {
        throw new GraphQLError(err.message, { extensions: { code: 'BAD_USER_INPUT' } });
      }
    },

    toggleActive: async (_, { staffId, isActive }, { user, req }) => {
      if (!user) {
        throw new GraphQLError('Unauthorized', { extensions: { code: 'UNAUTHORIZED' } });
      }
      if (user.role !== 'SUPER_ADMIN') {
        throw new GraphQLError('Forbidden', { extensions: { code: 'FORBIDDEN' } });
      }
      try {
        return await toggleActive({ staffId, isActive, actor: user, ipAddress: req?.ip });
      } catch (err) {
        throw new GraphQLError(err.message, { extensions: { code: 'BAD_USER_INPUT' } });
      }
    },
  },
};

export default staffResolvers;
