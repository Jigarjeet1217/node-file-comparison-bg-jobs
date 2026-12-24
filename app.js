(async () => {
	global.logger = require('./utils/logger')();

	const { db, initializeDatabase } = require('./database/initialize_db');

	await initializeDatabase();
})()