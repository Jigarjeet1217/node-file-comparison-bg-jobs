const Redis = require('ioredis');

const redis = new Redis({
	host: process.env.REDIS_HOST || '127.0.0.1',
	port: Number(process.env.REDIS_PORT || 6379),
	password: process.env.REDIS_PASSWORD || undefined,
	db: Number(process.env.REDIS_DB || 0),

	// Retry connection when Redis is temporarily unavailable
	retryStrategy(times) {
		return Math.min(times * 500, 5000);
	},

	// Keep the connection available for application use
	// This setting is needed by bullmq to actively retry during temporary redis outage
	maxRetriesPerRequest: null
});

redis.on('connect', () => {
	logger.info('Redis connection established');
});

redis.on('ready', () => {
	logger.info('Redis is ready');
});

redis.on('error', (error) => {
	logger.error('Redis connection error', error);
});

redis.on('close', () => {
	logger.warn('Redis connection closed');
});

async function healthCheck() {
	try {
		const response = await redis.ping();
		return { status: response === 'PONG' ? 'healthy' : 'unhealthy', response };
	} catch (error) {
		logger.error('Redis health check failed', error);
		return { status: 'unhealthy', message: error.message };
	}
}

module.exports = { redis, healthCheck };