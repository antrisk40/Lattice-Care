import authTypeDefs from '#src/graphql/modules/auth/auth.typedefs.js';
import authResolvers from '#src/graphql/modules/auth/auth.resolvers.js';
import patientTypeDefs from '#src/graphql/modules/patient/patient.typedefs.js';
import patientResolvers from '#src/graphql/modules/patient/patient.resolvers.js';
import vitalsTypeDefs from '#src/graphql/modules/vitals/vitals.typedefs.js';
import vitalsResolvers from '#src/graphql/modules/vitals/vitals.resolvers.js';
import staffTypeDefs from '#src/graphql/modules/staff/staff.typedefs.js';
import staffResolvers from '#src/graphql/modules/staff/staff.resolvers.js';

export const typeDefs = [authTypeDefs, patientTypeDefs, vitalsTypeDefs, staffTypeDefs];
export const resolvers = [authResolvers, patientResolvers, vitalsResolvers, staffResolvers];

