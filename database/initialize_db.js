const knex = require('knex');
const path = require('path');
const fs = require('fs');
const cwd = process.cwd();
const knexConfig = require('../knexfile');

// give soure point of initializing db
const db = knex(knexConfig.development);

async function initializeDatabase() {
	const migDir = path.join(cwd, 'database', 'migrations')
	const seedDir = path.join(cwd, 'database', 'seeds')

	try {
		// check and create migrations and seeds directory if it dont exists
		if (!fs.existsSync(migDir)) fs.mkdirSync(migDir)
		if (!fs.existsSync(seedDir)) fs.mkdirSync(seedDir)

		logger.info('Creating database schema...');
		await db.raw('CREATE SCHEMA IF NOT EXISTS main');

		logger.info("Running database migrations....");
		await db.migrate.latest();
		logger.info("Database migrations completed!!!");


		// run seed file manually once on db configuration
		// logger.info("Running database seeds....");
		// await db.seed.run();
		// logger.info("Database seeds completed!!!");
	} catch (error) {
		logger.error("Database migration failed", error);
		throw error;
	}
}

module.exports = {
	db,
	initializeDatabase
}