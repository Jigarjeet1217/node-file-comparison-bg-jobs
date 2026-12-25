async function processReport(job) {
	logger.info('Processing report...');
	logger.info(`Job id: ${job.id}`);
	logger.info(`Job name: ${job.name}`);
	logger.info(`Job data: ${job.data}`);
	logger.info(`Job retry/attempt number: ${job.attemptsMade + 1}`);

	// Simulate a time-consuming operation
	await new Promise(resolve => setTimeout(resolve, 5000));

	return {
		status: 'success',
		message: 'Report generated successfully',
		jobId: job.id
	};
}

module.exports = processReport;