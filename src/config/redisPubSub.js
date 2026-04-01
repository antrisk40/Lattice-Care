import { createClient } from 'redis';

export async function createRedisPubSubClients() {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';

  const pubClient = createClient({ url });
  const subClient = pubClient.duplicate();

  pubClient.on('error', (err) => console.error('Redis(pub) error', err));
  subClient.on('error', (err) => console.error('Redis(sub) error', err));

  await pubClient.connect();
  await subClient.connect();

  return { pubClient, subClient };
}

