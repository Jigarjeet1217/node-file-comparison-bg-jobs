const { Queue } = require('bullmq');
const { redis } = require('../../utils/redis');

const reportQueue = new Queue('report-generation', {
	connection: redis,
	defaultJobOptions: {
		attempts: 3, // max no of processing attempts for a job

		// how long to wait brfore retrying a failed job
		backoff: {
			// type = fixed - equal waiting time in each attempt
			// type = exponential - increate the waiting time after each attempt
			type: 'exponential',
			delay: 2000
		},
		removeOnComplete: 100, // how many completed jobs retain in redis
		removeOnFail: 500 // how many failed jobs retain in redis
	},
})

module.exports = reportQueue;