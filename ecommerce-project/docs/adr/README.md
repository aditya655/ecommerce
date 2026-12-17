# Architecture Decision Records

One file per important decision: what was decided, why, and what was rejected.
An ADR is never rewritten after it's accepted. If a decision changes, write a new ADR and mark the old one "Superseded by ADR-00X".

| ADR | Decision | Status |
|---|---|---|
| [001](001-hosting-on-aws.md) | Host v2 on AWS: React on S3 + CloudFront, API on Elastic Beanstalk (Docker) | Accepted |
| [002](002-database-rds.md) | PostgreSQL on Amazon RDS | Accepted |
| [003](003-build-login-myself.md) | Build login and sessions myself, with proven libraries for the crypto | Accepted |

## Template

```markdown
# ADR-00X: <decision as a short sentence>
Status: Proposed / Accepted / Superseded by ADR-00Y · Date: YYYY-MM-DD

## Context
What problem forced a choice? What constraints mattered?

## Decision
What I chose.

## Alternatives considered
What I rejected, and why.

## Consequences
What gets easier, what gets harder, what to revisit later.
```
