import gql from 'graphql-tag';

const vitalsTypeDefs = gql`
  type VitalsRecord {
    id: ID!
    patientId: String!
    heartRate: Int!
    systolicBP: Int!
    diastolicBP: Int!
    oxygenSpO2: Int!
    recordedById: String!
    recordedAt: String!
  }

  extend type Mutation {
    addVitals(
      patientId: ID!
      heartRate: Int!
      systolicBP: Int!
      diastolicBP: Int!
      oxygenSpO2: Int!
    ): VitalsRecord!
  }
`;

export default vitalsTypeDefs;

