const { Worker } = require('bullmq');
const processReport = require('../processors/report-processor');

const connection = {
	host: process.env.REDIS_HOST || '127.0.0.1',
	port: Number(process.env.REDIS_PORT || 6379),
	password: process.env.REDIS_PASSWORD || undefined,
	db: Number(process.env.REDIS_DB || 0),
	maxRetriesPerRequest: null
};

const reportWorker = new Worker('report-generation', processReport, { connection, concurrency: 2 });

reportWorker.on('completed', (job, result) => {
	logger.info(`Job ${job.id} completed`);
	logger.info('Result:', result);
});

reportWorker.on('failed', (job, error) => {
	logger.error(`Job ${job?.id} failed:`, error.message);
	logger.error('Attempts made:', job?.attemptsMade);
	logger.error('Error:', error.message);
});

reportWorker.on('error', error => {
	logger.error('Worker error:', error);
});

logger.info('Report worker started...');
module.exports = reportWorker;