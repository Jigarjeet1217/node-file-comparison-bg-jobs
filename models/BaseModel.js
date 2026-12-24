const { Model } = require('objection');
const db = require('../database/knex');

class BaseModel extends Model {
	static get modelPaths() {
		return [__dirname];
	}
}

// Bind the shared Knex instance once
BaseModel.knex(db);

module.exports = BaseModel;