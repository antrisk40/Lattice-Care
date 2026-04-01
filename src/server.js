import { createServer } from 'http';

import { createApp } from '#src/app.js';
import { attachApollo } from '#src/graphql/apollo.js';
import { initSocket } from '#src/realtime/socket.js';

async function startServer() {
  const app = createApp();
  const httpServer = createServer(app);

  // Real-Time Layer: attach Socket.io to the HTTP server
  initSocket(httpServer, { corsOrigin: process.env.CLIENT_URL || 'http://localhost:3000' });

  await attachApollo(app);

  const PORT = process.env.PORT || 4000;
  httpServer.listen(PORT, () => {
    console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`);
    console.log(`🔑 REST Auth endpoints available at http://localhost:${PORT}/api/auth`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
