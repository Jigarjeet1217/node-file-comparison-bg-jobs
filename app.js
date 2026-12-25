global.logger = require('./utils/logger')();
const { addReportJob } = require('./jobs/queues/report-producer');
const { redis } = require('./utils/redis');

(async () => {
	const { db, initializeDatabase } = require('./database/initialize_db');
	try {

		// test redis connection
		// const response = await redis.ping();
		// console.log('Redis PING:', response)

		// add first job
		await addReportJob({ reportName: 'Monthly Sales Report', requestedByUser: 'Mohan', userId: 45 })

		// initialize databases
		await initializeDatabase();
	} catch (error) {
		logger.error(`Application went down, error: ${error}`);
		await db.destroy();
	}
})()