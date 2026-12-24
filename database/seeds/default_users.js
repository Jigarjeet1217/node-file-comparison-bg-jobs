exports.seed = async function (knex) {
	// Clear existing users and reset identity
	await knex.raw('TRUNCATE TABLE main.users RESTART IDENTITY');

	// Read password from environment variable
	const password = process.env.SEED_USER_PASSWORD;

	if (!password) {
		throw new Error('SEED_USER_PASSWORD is missing from environment variables');
	}

	// Insert default user
	await knex.withSchema('main').table('users').insert({
		first_name: 'Gurniwaz',
		middle_name: null,
		last_name: 'Singh',
		login: 'gurniwaz',
		password,
		phone: '+916523453534',
		role: 'superadmin',
		email: 'gur.sin@gmail.com',
		address: '123 Main Street',
		state: 'Punjab',
		pincode: '147001',
		country: 'India',
		created_by: null,
		updated_by: null
	});
};
