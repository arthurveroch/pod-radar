import "dotenv/config";
import {Client} from "pg";
import {readFile} from "node:fs/promises";
// Only disposable local CI/test databases. Never run on a live database.
const url=new URL(process.env.TEST_DATABASE_URL??""),tenant=new URL(process.env.TEST_TENANT_DATABASE_URL??"");
if(!["127.0.0.1","localhost"].includes(url.hostname)||!url.pathname.endsWith("_test")||tenant.host!==url.host||tenant.pathname!==url.pathname||tenant.username!=="pod_radar_tenant")throw Error("Disposable local test DB required");
const client=new Client({connectionString:url.toString()});
await client.connect();
try{
 const password=decodeURIComponent(tenant.password).replaceAll("'","''");
 const exists=await client.query("SELECT 1 FROM pg_roles WHERE rolname='pod_radar_tenant'");
 await client.query((exists.rowCount?"ALTER ROLE":"CREATE ROLE")+" pod_radar_tenant LOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT PASSWORD '"+password+"'");
 await client.query(await readFile("prisma/roles/tenant-grants.sql","utf8"));
}finally{await client.end();}
