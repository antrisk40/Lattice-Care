import gql from 'graphql-tag';

const patientTypeDefs = gql`
  type Patient {
    id: ID!
    mrn: String!
    firstName: String!
    lastName: String!
    ward: String
    status: String!
    assignedDoctorId: String
    createdAt: String!
    updatedAt: String!
  }

  input AdmitPatientInput {
    mrn: String!
    firstName: String!
    lastName: String!
    ward: String
    assignedDoctorId: ID
  }

  input ReassignPatientInput {
    assignedDoctorId: ID
  }

  input TransferPatientInput {
    ward: String!
  }

  extend type Mutation {
    admitPatient(input: AdmitPatientInput!): Patient
    dischargePatient(patientId: ID!): Patient!
    reassignDoctor(patientId: ID!, input: ReassignPatientInput!): Patient!
    transferPatient(patientId: ID!, input: TransferPatientInput!): Patient!
  }

  extend type Query {
    myPatients: [Patient!]!
    getPatients(wardName: String): [Patient!]!
  }
`;

export default patientTypeDefs;

