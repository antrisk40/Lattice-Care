import gql from 'graphql-tag';

const staffTypeDefs = gql`
  type Staff {
    id: ID!
    email: String!
    role: String!
    ward: String
    isActive: Boolean!
    createdAt: String!
  }

  input CreateStaffInput {
    email: String!
    password: String!
    role: String!           # DOCTOR | NURSE
    ward: String            # assigned on creation
  }

  extend type Query {
    listStaffs: [Staff!]!
  }

  extend type Mutation {
    createStaff(input: CreateStaffInput!): Staff!
    assignWard(staffId: ID!, ward: String!): Staff!
    toggleActive(staffId: ID!, isActive: Boolean!): Staff!
  }
`;

export default staffTypeDefs;
