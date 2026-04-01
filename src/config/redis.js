import Redis from 'ioredis';

// Connect to Redis for caching and blacklisting
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

redis.on('error', (err) => console.error('Redis Client Error', err));
redis.on('connect', () => console.log('Redis connected successfully'));

export default redis;
