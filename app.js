(async () => {
	try {
		global.logger = require('./utils/logger')();
		const { db, initializeDatabase } = require('./database/initialize_db');

		// initialize databases
		await initializeDatabase();
	} catch (error) {
		logger.error(`Application went down, error: ${error}`);
		await db.destroy();
	}
})()