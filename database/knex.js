
const knex = require('knex');
const { Model } = require('objection');
const knexConfig = require('../knexfile');
if (!global.logger) global.logger = require('../utils/logger')();

// Create Knex instance
const db = knex(knexConfig.development);

// Bind Knex instance to Objection.js
Model.knex(db);

// Slow query threshold in milliseconds
const SLOW_QUERY_THRESHOLD = Number(process.env.DB_SLOW_QUERY_MS || 1000);

// Store query start times
const queryTimes = new Map();

function logQueryDuration(query, startTime) {
	const duration = Number(process.hrtime.bigint() - startTime) / 1e6;
	const details = { durationMs: Number(duration.toFixed(2)), sql: query.sql };

	if (duration >= SLOW_QUERY_THRESHOLD) logger.db.warn('Slow query detected', details);
	else logger.db.info('Query executed', details);

}

// Query execution started
db.on('query', (query) => {
	const uid = query.__knexQueryUid;

	if (!uid) return;

	queryTimes.set(uid, { startTime: process.hrtime.bigint() });
});

// Query executed successfully
db.on('query-response', (response, query) => {
	const uid = query.__knexQueryUid;
	const queryInfo = queryTimes.get(uid);

	if (!queryInfo) return;
	logQueryDuration(query, queryInfo.startTime);
	queryTimes.delete(uid);
});

// Query execution failed
db.on('query-error', (error, query) => {
	const uid = query.__knexQueryUid;
	const queryInfo = queryTimes.get(uid);

	if (queryInfo) {
		logQueryDuration(query, queryInfo.startTime);
		queryTimes.delete(uid);
	}

	logger.db.error('Query execution failed', { message: error.message, sql: query.sql });
});

/**
 * Execute operations inside a database transaction.
 *
 * Automatically commits when successful
 * and rolls back when an error occurs.
 *
 * @param {Function} callback
 * @returns {Promise<*>}
 */
db.withTransaction = async function (callback) {
	if (typeof callback !== 'function') { throw new TypeError('Transaction callback must be a function'); }
	const startTime = process.hrtime.bigint();

	try {
		return await db.transaction(async (trx) => {
			return await callback(trx);
		});

	} catch (error) {
		logger.db.error('Transaction failed', { message: error.message });
		throw error;
	} finally {
		const duration = Number(process.hrtime.bigint() - startTime) / 1e6;
		logger.db.info('Transaction completed', { durationMs: Number(duration.toFixed(2)) });
	}
};

db.getPoolStats = function () {
	const pool = db.client.pool;
	if (!pool) return null;

	return {
		used: pool.numUsed(),
		free: pool.numFree(),
		pendingAcquires: pool.numPendingAcquires(),
		pendingCreates: pool.numPendingCreates()
	};
};

db.healthCheck = async function () {
	try {
		await db.raw('SELECT 1');
		return { status: 'healthy', database: 'connected' };
	} catch (error) {
		logger.db.error('Database health check failed', error);
		return { status: 'unhealthy', database: 'disconnected', message: error.message };
	}
};

module.exports = db;
