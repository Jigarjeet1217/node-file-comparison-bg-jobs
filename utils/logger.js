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

	const logDirectory = path.resolve(process.cwd(), config.logDirectory);

	fs.mkdirSync(logDirectory, { recursive: true });

	winston.addColors(config.logColors);

	const serializeContext = (context) => {
		if (context === null || context === undefined) return '';

		if (context instanceof Error) {
			return JSON.stringify({ message: context.message, stack: context.stack });
		}

		try {
			return JSON.stringify(context);
		} catch {
			return String(context);
		}
	};

	const createTextFormat = (upperCase = false) => {
		return printf(({ timestamp, level, message, ...metadata }) => {
			const logLevel = upperCase ? level.toUpperCase() : level;
			const context = Object.keys(metadata).length ? ` ${serializeContext(metadata)}` : '';
			return `${timestamp} [${logLevel}]: ${message}${context}`;
		});
	};

	const fileFormat = combine(
		timestamp({ format: config.logFileDateFormat }),
		config.logFormatType === 'json' ? json() : createTextFormat(true)
	);

	const consoleFormat = combine(
		colorize({ all: true }),
		timestamp({ format: config.logFileDateFormat }),
		createTextFormat()
	);

	function createTransports(prefix, levels) {
		const transports = [];
		levels.forEach(level => {
			transports.push(
				new DailyRotateFile({
					filename: path.join(logDirectory, `${prefix}-${level}-%DATE%.log`),
					datePattern: 'DD-MM-YYYY',
					...config.logFileRotation,
					format: fileFormat,
					level
				})
			);
		});

		if (config.printToConsole) {
			transports.push(new winston.transports.Console({ format: consoleFormat }));
		}

		return transports;
	}

	const appLogger = winston.createLogger({
		level: process.env.log_level || config.log_level,
		transports: createTransports('App', ['error', 'warn', 'info', 'debug'])
	});

	const dbLogger = winston.createLogger({
		level: process.env.DB_LOG_LEVEL || config.log_level,
		transports: createTransports('DB', ['error', 'warn', 'info', 'debug'])
	});

	function createLogMethods(logger) {
		return {
			info: (message, context = null) => logger.info(message, { context }),
			warn: (message, context = null) => logger.warn(message, { context }),
			debug: (message, context = null) => logger.debug(message, { context }),
			error: (message, error = null) => logger.error(message, { error: error instanceof Error ? { message: error.message, stack: error.stack } : error })
		};
	}
	return {
		...createLogMethods(appLogger),
		db: createLogMethods(dbLogger)
	};
}
