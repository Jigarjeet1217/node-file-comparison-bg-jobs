require('dotenv').config({ path: './secrets/dev.env' });

if (!global.logger) global.logger = require('../utils/logger')();
const reportWorker = require('./workers/report-worker');

async function shutdown() {
	console.log('Shutting down worker...');
	await reportWorker.close();
	process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);