-- Run as database owner after migrations. DBA creates login role pod_radar_tenant
-- first, with random password outside this file, NOSUPERUSER NOBYPASSRLS NOINHERIT.
-- This script assumes public schema and no preexisting role grants.
GRANT USAGE ON SCHEMA public TO pod_radar_tenant;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM pod_radar_tenant;
GRANT SELECT ON "Workspace" TO pod_radar_tenant;
GRANT UPDATE ("timezone","alertEmail","dailyDigest","betaAcceptedAt") ON "Workspace" TO pod_radar_tenant;
GRANT SELECT, INSERT, UPDATE, DELETE ON "Integration","Shop","Order","Incident","Claim","Notification" TO pod_radar_tenant;
GRANT SELECT, INSERT ON "Observation","AuditLog" TO pod_radar_tenant;
-- No role membership in owner, no TRUNCATE, no access to auth tables or billing event table.
