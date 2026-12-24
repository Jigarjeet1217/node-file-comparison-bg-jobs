const BaseModel = require('../utils/base.model');

class Users extends BaseModel {
	static get tableName() {
		return 'main.users';
	}

	static get idColumn() {
		return "id_user";
	}

	static get jsonSchema() {
		return {
			type: 'object',
			required: ["first_name", "login", "password"],
			properties: {
				"id_user": { "type": "integer", "readOnly": true },
				"first_name": { "type": "string", "maxLength": 1000 },
				"middle_name": { "type": ["string", "null"], "maxLength": 1000 },
				"last_name": { "type": ["string", "null"], "maxLength": 1000 },
				"login": { "type": "string", "maxLength": 255 },
				"initials": { "type": ["string", "null"], "maxLength": 2, "readOnly": true },
				"password": { "type": "string" },
				"phone": { "type": ["string", "null"], "maxLength": 30 },
				"role": { "type": "string" },
				"email": { "type": ["string", "null"], "maxLength": 320 },
				"address": { "type": ["string", "null"] },
				"state": { "type": ["string", "null"], "maxLength": 150 },
				"pincode": { "type": ["string", "null"], "maxLength": 20 },
				"country": { "type": ["string", "null"], "maxLength": 100 },
				"flag_active": { "type": "integer" },
				"flag_deleted": { "type": "integer" },
				"created_by": { "type": ["integer", "null"] },
				"created_date": { "type": "string", "format": "date-time" },
				"updated_by": { "type": ["integer", "null"] },
				"updated_date": { "type": "string", "format": "date-time" }
			}
		};
	}

	static get relationMappings() {
		return {};
	}
}

module.exports = Users;
