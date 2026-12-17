# ADR-001: Host v2 on AWS: React on S3 + CloudFront, API on Elastic Beanstalk (Docker)
Status: Accepted · Date: 2026-12-17

## Context
- v2 needs HTTPS everywhere (NFR-5), a real domain, and a PostgreSQL database (ADR-002).
- I hold an AWS certification and want to use AWS services that are common in industry, so the project shows skills employers look for.
- v1 already runs on Elastic Beanstalk (about $14 a month, paid from credits).
- Budget: about $77 of AWS credits left (expire 2027-03-15), then out of pocket (01 §7).
- Deadline: v2 by the end of December 2026, so there's little time to learn new tools.

## Decision
- **Frontend:** the built React app is stored in **S3** and served through **CloudFront**.
- **API:** the Express server runs in a Docker container on **Elastic Beanstalk's Docker platform**, on one small instance. CloudFront sends `/api/*` requests to it, so the site and the API share one domain and the session cookie needs no cross-site setup.
- **Domain and HTTPS:** a domain registered in **Route 53**, with a free **ACM** certificate on CloudFront (browser → CloudFront). CloudFront → Elastic Beanstalk also uses HTTPS, with a free **Let's Encrypt** certificate on the instance, set up by config files in the repo so it survives the instance being replaced. HTTP requests are redirected to HTTPS by CloudFront.
- **Locked down:** the instance's security group only accepts traffic from CloudFront, so nobody can reach the API directly.
- **Deploys:** GitHub Actions deploys on merge to `main`, logging in to AWS through an IAM role with **OIDC** (no AWS keys stored in GitHub).
- **Secrets:** the database password and session secret live in **SSM Parameter Store** (free standard tier), not in the repo.
- **Monitoring:** server logs go to **CloudWatch Logs**, with alarms for a failing health check, server errors (5xx) and high CPU, and one dashboard.
- **Cost:** **billing alarms** at $10 and $25 a month, set up on day one. v1 is shut down when v2 goes live.

## Alternatives considered
- **Elastic Beanstalk alone, serving React too (as v1 does):** simplest, but HTTPS on Elastic Beanstalk without CloudFront needs a load balancer. Putting CloudFront in front anyway makes serving React from S3 nearly free.
- **Serverless (Lambda + API Gateway):** high industry value, but my Express + sessions + PostgreSQL app would need an adapter, and Lambda opens many database connections, which needs RDS Proxy (paid) or a different query API. Kept as a possible v3 experiment.
- **ECS Fargate:** the most in-demand way to run containers, but it needs a load balancer (about +$25 a month together) and more learning than the deadline allows. Planned for v3.
- **Load balancer + ACM certificate for CloudFront → Elastic Beanstalk:** the cleanest HTTPS, but about $16–20 a month. Moves to v3 together with Fargate, which needs one anyway.
- **Leaving CloudFront → Elastic Beanstalk on HTTP:** free and common, but passwords and session cookies would cross the internet unencrypted on that leg, which breaks NFR-5.
- **Secrets Manager instead of Parameter Store:** about $0.40 per secret a month; its main extra, automatic rotation, is planned for v3.
- **Terraform for all of this:** high value, but a new tool under deadline pressure. Planned for v3; v2 is set up by hand and written down, which also gives a before-and-after story.

## Consequences
- Two deploy targets: the frontend to S3 (plus a CloudFront cache refresh), the backend to Elastic Beanstalk.
- The Let's Encrypt setup on the instance is the fiddliest part, and its renewal must keep working; a failed renewal would break the site after about 90 days.
- Requests now pass through CloudFront and nginx (on the instance) before reaching Express, so Express's `trust proxy` setting changes, which matters for the per-IP login lock (NFR-3; see 01 §7).
- About $25 a month in total with RDS (ADR-002), covered by credits until 2027-03-15.
- v3 path: Terraform for everything, the API moves to ECS Fargate behind a load balancer with an ACM certificate, Secrets Manager with rotation, and full observability.
