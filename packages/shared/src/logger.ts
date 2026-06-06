export interface LoggerOptions {
  prefix?: string;
  level?: "debug" | "info" | "warn" | "error";
}

const LOG_LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };

export class Logger {
  private level: number;
  private prefix: string;

  constructor(options: LoggerOptions = {}) {
    this.level = LOG_LEVELS[options.level ?? "info"];
    this.prefix = options.prefix ?? "";
  }

  debug(message: string, ...args: unknown[]): void {
    if (this.level <= LOG_LEVELS.debug) {
      console.debug(`\x1b[36m[DEBUG]\x1b[0m ${this.prefix}${message}`, ...args);
    }
  }

  info(message: string, ...args: unknown[]): void {
    if (this.level <= LOG_LEVELS.info) {
      console.info(`\x1b[32m[INFO]\x1b[0m ${this.prefix}${message}`, ...args);
    }
  }

  warn(message: string, ...args: unknown[]): void {
    if (this.level <= LOG_LEVELS.warn) {
      console.warn(`\x1b[33m[WARN]\x1b[0m ${this.prefix}${message}`, ...args);
    }
  }

  error(message: string, ...args: unknown[]): void {
    if (this.level <= LOG_LEVELS.error) {
      console.error(`\x1b[31m[ERROR]\x1b[0m ${this.prefix}${message}`, ...args);
    }
  }

  child(newPrefix: string): Logger {
    return new Logger({
      prefix: this.prefix ? `${this.prefix}/${newPrefix}` : newPrefix,
      level: Object.keys(LOG_LEVELS)[this.level] as "debug" | "info" | "warn" | "error",
    });
  }
}

export const logger = new Logger({
  prefix: "project-brain> ",
});

export function createLogger(prefix: string): Logger {
  return new Logger({ prefix: `project-brain/${prefix}> ` });
}
