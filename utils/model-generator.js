
const fs = require('fs');
const path = require('path');
const db = require('../database/knex');

// Parse command-line arguments
function getArguments() {
	const args = process.argv.slice(2);
	const options = {};

	for (const arg of args) {
		if (!arg.startsWith('--')) {
			throw new Error(`Invalid argument: ${arg}`);
		}

		const [key, ...valueParts] = arg.substring(2).split('=');
		const value = valueParts.join('=');

		if (!key || !value) {
			throw new Error(`Invalid argument format: ${arg}`);
		}

		options[key] = value;
	}

	return options;
}

// Validate PostgreSQL identifiers
function validateIdentifier(value, fieldName) {
	if (!value || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(value)) {
		throw new Error(`Invalid ${fieldName}: ${value}`);
	}
}

// Convert table name into PascalCase
function toPascalCase(value) {
	return value
		.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
		.split(/[^a-zA-Z0-9]+/)
		.filter(Boolean)
		.map(word =>
			word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
		)
		.join('');
}

// Map PostgreSQL data types to JSON Schema types
function getJsonSchemaType(column) {
	const type = column.data_type;

	let jsonType;

	switch (type) {
		case 'smallint':
		case 'integer':
		case 'bigint':
			jsonType = 'integer';
			break;

		case 'numeric':
		case 'decimal':
		case 'real':
		case 'double precision':
			jsonType = 'number';
			break;

		case 'boolean':
			jsonType = 'boolean';
			break;

		case 'json':
		case 'jsonb':
			jsonType = null;
			break;

		case 'ARRAY':
			return {
				type: 'array',
				items: {}
			};

		case 'date':
			return { type: 'string', format: 'date' };

		case 'time without time zone':
		case 'time with time zone':
			return { type: 'string', format: 'time' };

		case 'timestamp without time zone':
		case 'timestamp with time zone':
			return { type: 'string', format: 'date-time' };

		case 'USER-DEFINED':
			jsonType = 'string';
			break;

		default:
			jsonType = 'string';
	}

	if (column.is_nullable === 'YES') {
		return jsonType
			? { type: [jsonType, 'null'] }
			: { type: ['object', 'null'] };
	}

	return jsonType ? { type: jsonType } : { type: 'object' };
}

// Generate JSON Schema from database columns
function generateJsonSchema(columns) {
	const required = [];
	const properties = {};

	for (const column of columns) {
		const property = getJsonSchemaType(column);

		if (column.character_maximum_length) {
			property.maxLength = Number(column.character_maximum_length);
		}

		if (
			column.is_identity === 'YES' ||
			column.is_generated !== 'NEVER'
		) {
			property.readOnly = true;
		}

		properties[column.column_name] = property;

		if (
			column.is_nullable === 'NO' &&
			column.column_default === null &&
			column.is_identity === 'NO' &&
			column.is_generated === 'NEVER'
		) {
			required.push(column.column_name);
		}
	}

	return {
		type: 'object',
		required,
		properties
	};
}

// Format JSON Schema with each property on a single line
function formatJsonSchema(schema) {
	const properties = Object.entries(schema.properties)
		.map(([key, value]) => {
			const formattedProperties = Object.entries(value)
				.map(([property, propertyValue]) =>
					`"${property}": ${JSON.stringify(propertyValue)}`
				)
				.join(', ');

			return `                "${key}": { ${formattedProperties} }`;
		})
		.join(',\n');

	return `{
            type: 'object',
            required: ${JSON.stringify(schema.required)},
            properties: {
${properties}
            }
        }`;
}

// Fetch table columns
async function getTableColumns(schema, table) {
	const result = await db.raw(`
        SELECT
            column_name,
            data_type,
            udt_name,
            is_nullable,
            column_default,
            is_identity,
            is_generated,
            character_maximum_length,
            numeric_precision,
            numeric_scale
        FROM information_schema.columns
        WHERE table_schema = ?
          AND table_name = ?
        ORDER BY ordinal_position
    `, [schema, table]);

	if (!result.rows.length) {
		throw new Error(
			`Table ${schema}.${table} does not exist or has no visible columns`
		);
	}

	return result.rows;
}

// Fetch actual primary key columns
async function getPrimaryKey(schema, table) {
	const result = await db.raw(`
        SELECT attribute.attname AS column_name
        FROM pg_constraint constraint_info
        JOIN pg_class table_info
            ON table_info.oid = constraint_info.conrelid
        JOIN pg_namespace schema_info
            ON schema_info.oid = table_info.relnamespace
        JOIN LATERAL unnest(constraint_info.conkey)
            WITH ORDINALITY AS key_column(attnum, position)
            ON TRUE
        JOIN pg_attribute attribute
            ON attribute.attrelid = table_info.oid
           AND attribute.attnum = key_column.attnum
        WHERE constraint_info.contype = 'p'
          AND schema_info.nspname = ?
          AND table_info.relname = ?
        ORDER BY key_column.position
    `, [schema, table]);

	if (!result.rows.length) {
		throw new Error(`No primary key found for ${schema}.${table}`);
	}

	const primaryKeys = result.rows.map(row => row.column_name);

	return primaryKeys.length === 1
		? primaryKeys[0]
		: primaryKeys;
}

// Generate model file
async function generateModel({ schema, table }) {
	validateIdentifier(schema, 'schema name');
	validateIdentifier(table, 'table name');

	console.log('\nInspecting database table...');

	const columns = await getTableColumns(schema, table);
	const primaryKey = await getPrimaryKey(schema, table);

	const modelName = toPascalCase(table);
	const fileName = `${modelName}.js`;

	const modelsDirectory = path.resolve(__dirname, '..', 'models');
	const outputPath = path.join(modelsDirectory, fileName);

	fs.mkdirSync(modelsDirectory, { recursive: true });

	if (fs.existsSync(outputPath)) {
		throw new Error(`Model already exists: ${outputPath}`);
	}

	const jsonSchema = generateJsonSchema(columns);
	const formattedSchema = formatJsonSchema(jsonSchema);

	const modelContent = `
const BaseModel = require('../utils/base.model');

class ${modelName} extends BaseModel {
    static get tableName() {
        return '${schema}.${table}';
    }

    static get idColumn() {
        return ${JSON.stringify(primaryKey)};
    }

    static get jsonSchema() {
        return ${formattedSchema};
    }

    static get relationMappings() {
        return {};
    }
}

module.exports = ${modelName};
`.trimStart();

	fs.writeFileSync(outputPath, modelContent, 'utf8');

	console.log('\nModel generated successfully!');
	console.log('--------------------------------');
	console.log(`Model Name  : ${modelName}`);
	console.log(`Schema      : ${schema}`);
	console.log(`Table       : ${table}`);
	console.log(`Primary Key : ${JSON.stringify(primaryKey)}`);
	console.log(`Columns     : ${columns.length}`);
	console.log(`Output      : ${outputPath}\n`);
}

// Main execution
async function main() {
	try {
		const options = getArguments();

		if (!options.schema || !options.table) {
			console.log(`
				Usage:
				node utils/model-generator.js --schema=main --table=users

				Arguments:
				--schema    Database schema name (required)
				--table     Database table name (required)
			`);
			process.exitCode = 1;
			return;
		}

		await generateModel({
			schema: options.schema,
			table: options.table
		});

	} catch (error) {
		console.error('\nModel generation failed:', error.message);
		process.exitCode = 1;
	} finally {
		await db.destroy();
	}
}

main();
