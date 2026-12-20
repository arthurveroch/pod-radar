import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "@/generated/prisma/client";
const globalDb = globalThis as unknown as {db?:PrismaClient;tenantDb?:PrismaClient};
function client(url:string){return new PrismaClient({adapter:new PrismaPg({connectionString:url,connectionTimeoutMillis:5000,max:5})});}
// Privileged control plane only: auth, workspace provisioning, worker scan, billing, rate limit.
export function db(){
  if(!process.env.DATABASE_URL) throw new Error("Database is not configured");
  return globalDb.db??=client(process.env.DATABASE_URL);
}
export type TenantTx=Prisma.TransactionClient;
export async function tenantTx<T>(workspaceId:string,run:(tx:TenantTx)=>Promise<T>):Promise<T>{
  if(!workspaceId)throw new Error("Tenant context required");
  const url=process.env.TENANT_DATABASE_URL;
  if(!url&&process.env.NODE_ENV==="production")throw new Error("Restricted tenant database is required");
  const p=url?(globalDb.tenantDb??=client(url)):db();
  return p.$transaction(async tx=>{
    if(url){
      const checks=await tx.$queryRaw<{ok:boolean}[]>`SELECT bool_and(row_security_active(t::regclass)) AS ok FROM unnest(ARRAY['"Workspace"','"Integration"','"Shop"','"Order"','"Observation"','"Incident"','"Claim"','"AuditLog"','"Notification"']) AS t`;
      if(!checks[0]?.ok)throw new Error("Tenant database role bypasses row security");
    }
    await tx.$queryRaw`SELECT set_config('pod.workspace_id', ${workspaceId}, true)`;
    return run(tx);
  },{maxWait:5000,timeout:20000});
}
export async function lockWorkspace(tx:TenantTx,workspaceId:string){
  // Serializes control-plane and tenant data-plane mutations; never hold across remote provider I/O.
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${workspaceId},0))`;
}
