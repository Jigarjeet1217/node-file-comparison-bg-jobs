// Update with your config settings.
require('dotenv').config({ path: './secrets/dev.env' });

module.exports = {

	development: {
		client: 'postgresql',
		connection: {
			host: '127.0.0.1',
			port: Number(process.env.POSTGRES_PORT),
			database: process.env.POSTGRES_DB,
			user: process.env.POSTGRES_USER,
			password: process.env.POSTGRES_PASSWORD
		},
		pool: {
			min: 2,
			max: 10
		},
		migrations: {
			directory: "./database/migrations/ddl",
			tableName: "knex_migrations_ddl",

			// directory: "./database/migrations/dml",
			// tableName: "knex_migrations_ddl"

			schemaName: 'public'
		},

		seeds: {
			directory: "./database/seeds"
		}
	},

};
