const reportQueue = require("./report-queue");

async function addReportJob(data) {
	const job = await reportQueue.add('generate-queue', data);
	logger.info(`Job added, job id:${job.id}`);

	return job;
}

module.exports = { addReportJob };