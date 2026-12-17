import { Router } from 'express';

// GET /api/health: the load balancer, Elastic Beanstalk and CloudWatch alarms call this to check the server is up (ADR-001).
// Later it also checks the database connection.
export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({ status: 'ok', uptimeSeconds: Math.round(process.uptime()) });
});
