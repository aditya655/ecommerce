import type { NextFunction, Request, Response } from 'express';

// Last stop for any error a route throws or passes to next(error).
// The full error goes to the logs; the user only sees a generic message plus the request ID,
// so nothing internal leaks out (NFR-13: a clear message, not a broken page).
// Express knows this is an error handler because it takes 4 parameters, so `_next` must stay.
export function errorHandler(error: unknown, req: Request, res: Response, _next: NextFunction) {
  req.log.error({ err: error }, 'Unhandled error');
  res.status(500).json({ error: 'Something went wrong. Please try again.', requestId: req.id });
}
