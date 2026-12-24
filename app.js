(async () => {
	const { db, initializeDatabase } = require('./database/initialize_db');
	try {
		global.logger = require('./utils/logger')();

		// initialize databases
		await initializeDatabase();
	} catch (error) {
		logger.error(`Application went down, error: ${error}`);
		await db.destroy();
	}
})()