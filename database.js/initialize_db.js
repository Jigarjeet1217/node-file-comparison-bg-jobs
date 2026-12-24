const knex = require('knex');
const knexConfig = require('../knexfile');

// give soure point of initializing db
const db = knex(knexConfig.development);

async function initializeDatabase() {
	try {

		console.log("Running database migrations....");
		await db.migrate.latest();
		console.log("Database migrations completed!!!");

		console.log("Running database seeds....");
		await db.seed.run();
		console.log("Database seeds completed!!!");
	} catch (error) {
		console.log("Database migration failed", error);
		throw error;
	}
}

module.exports = {
	db,
	initializeDatabase
}