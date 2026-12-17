import { pino } from 'pino';
import { config } from './config.ts';

// Structured logs: one JSON object per line, which CloudWatch Logs can search by field (ADR-001).
// Never log passwords, tokens or cookies (NFR-1).
export const logger = pino({
  level: config.LOG_LEVEL,
  redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
});
