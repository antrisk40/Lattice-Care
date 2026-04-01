import gql from 'graphql-tag';

const authTypeDefs = gql`
  type AuthPayload {
    accessToken: String!
    user: Staff!
  }

  type Staff {
    id: ID!
    email: String!
    role: String!
    ward: String
    isActive: Boolean!
  }

  type Mutation {
    login(email: String!, password: String!): AuthPayload!
  }

  type Query {
    _empty: String
  }
`;

export default authTypeDefs;
