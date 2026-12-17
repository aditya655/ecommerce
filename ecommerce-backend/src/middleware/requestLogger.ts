import { randomUUID } from 'node:crypto';
import { pinoHttp } from 'pino-http';
import { logger } from '../logger.ts';

// Gives every request an ID, sends it back in the X-Request-Id header,
// and logs one line per request with its method, URL, status and duration.
// The ID ties together every log line for one request, and a user can quote it in a bug report.
export const requestLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const existing = req.headers['x-request-id'];
    const id = typeof existing === 'string' && existing.length > 0 ? existing : randomUUID();
    res.setHeader('X-Request-Id', id);
    return id;
  },
  // Health checks run every few seconds when deployed; they'd drown out real requests.
  autoLogging: { ignore: (req) => req.url === '/api/health' },
});
