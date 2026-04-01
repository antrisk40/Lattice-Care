import express from 'express';
import cors from 'cors';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';

import { typeDefs, resolvers } from '#src/graphql/schema.js';
import { buildContext } from '#src/graphql/context.js';

export async function attachApollo(app) {
  const server = new ApolloServer({ typeDefs, resolvers });
  await server.start();

  app.use(
    '/graphql',
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      credentials: true,
    }),
    // Apollo's Express middleware expects `req.body` to exist.
    // When you visit `/graphql` via a browser (GET) there is no JSON body,
    // so we initialize it to prevent noisy warnings.
    (req, _res, next) => {
      if (req.method === 'GET' && req.body === undefined) req.body = {};
      next();
    },
    // Ensure req.body is populated for Apollo
    express.json(),
    expressMiddleware(server, {
      context: buildContext,
    })
  );

  return server;
}

