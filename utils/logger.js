module.exports = (config) => {

	const defaultConfig = {
		logDirectory: 'logs',
		logColors: {
			error: 'red',
			warn: 'yellow',
			info: 'green',
			debug: 'cyan'
		},
		logFileRotation: {
			maxFiles: '5d', // how long to retain log files
			maxSize: '10m' // 10MB max size of each file
		},
		log_level: 'debug',
		logFormatType: 'txt',
		printToConsole: true,
		logFileDateFormat: 'YYYY-MM-DD HH:mm:ss:ms'
	}

	config = {
		...defaultConfig,
		...config || {}
	};

	const path = require('path');
	const fs = require('fs');
	const winston = require('winston');
	const { format } = winston;
	const DailyRotateFile = require('winston-daily-rotate-file');
	const { colorize, timestamp, json, printf, combine } = format;

	let transports = [];

	// create logger transport 1 - logs folder
	let logDirectory = path.resolve(process.cwd(), config.logDirectory);
	fs.mkdirSync(logDirectory, { recursive: true });

	// add global logging colors
	winston.addColors(config.logColors);

	// adding global scoped formatter
	let consoleFormat = combine(
		colorize({ all: true }),
		timestamp({ format: config.logFileDateFormat }),
		// json(),
		printf(({ timestamp, level, message }) => `${timestamp} [${level}]: ${message}`)
	)

	let logLevels = ['error', 'warn', 'info', 'debug'];

	const fileFormat = combine(
		timestamp({ format: config.logFileDateFormat }),
		config.logFormatType === 'json' ? json() : printf(({ timestamp, level, message }) => `${timestamp} [${level.toUpperCase()}]: ${message}`)
	)

	logLevels.forEach(lvl => {
		transports.push(
			new DailyRotateFile({
				filename: `${config.logDirectory}/App-${lvl}-%DATE%.log`,
				datePattern: 'DD-MM-YYYY',
				...config.logFileRotation,
				format: fileFormat,
				level: lvl
			}))
	})

	if (config.printToConsole) {
		transports.push(new winston.transports.Console({ format: consoleFormat, }))
	}

	const logger = winston.createLogger({
		level: process.env.log_level || config.log_level || 'debug',
		transports
	});

	// changing default logger paramters
	return {
		...logger,
		info: (msg, context = null) => logger.info(`${msg} ${context || ''}`),
		warn: (msg, context = null) => logger.warn(`${msg} ${context || ''}`),
		debug: (msg, context = null) => logger.debug(`${msg} ${context || ''}`),
		error: (msg, error) => logger.error(`${msg} ${error?.stack ?? error?.message ?? error ?? null}`)
	};
}