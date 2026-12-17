# ADR-002: PostgreSQL on Amazon RDS
Status: Accepted · Date: 2026-12-17

## Context
- v2 moves from SQLite to PostgreSQL with `pg` and parameterized SQL (03 Decisions).
- The database needs daily backups that can be restored (NFR-12).
- I want to stay on AWS (ADR-001), and the budget is credits until 2027-03-15, then out of pocket (01 §7).
- Elastic Beanstalk treats its instances as disposable: it can replace one during a deploy or a failed health check, and anything stored on it is lost.

## Decision
- **Amazon RDS for PostgreSQL**, on a **db.t4g.micro** instance, single Availability Zone, with automated daily backups turned on.
- Created **only in deploy week**. Until then I develop against PostgreSQL on my laptop.
- **Stopped between demos** if the credits run low. A stopped instance only bills for storage, but AWS starts it again automatically after 7 days.
- Not publicly reachable: only the API server's security group can connect to it.
- The password is kept in SSM Parameter Store (ADR-001).

## Alternatives considered
- **PostgreSQL on the Elastic Beanstalk instance:** free, but the data would be lost whenever the instance is replaced.
- **PostgreSQL on its own EC2 instance:** about $8–11 a month, only a little cheaper than RDS, and I'd have to write and test backups and apply updates myself.
- **Neon (free hosted PostgreSQL):** free and works with `pg`, but it isn't AWS, and using AWS's managed database is part of the goal.

## Consequences
- Backups, point-in-time restore and minor version updates are handled by AWS, which covers NFR-12.
- About $13–16 a month while running: the largest single cost in v2.
- Single Availability Zone means a short outage if that zone has problems. That's acceptable for a demo against the 99% uptime target (NFR-12).
- Moving to a different setup later (for example, RDS created by Terraform in v3) only changes the connection details, not the code.
