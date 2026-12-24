
const knex = require('knex');
const { Model } = require('objection');
const knexConfig = require('../knexfile');

// Create Knex instance
const db = knex(knexConfig.development);

// Bind Knex instance to Objection.js
Model.knex(db);

module.exports = db;
