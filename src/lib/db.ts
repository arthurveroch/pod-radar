import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
const globalDb = globalThis as unknown as {db?:PrismaClient};
export function db(){
  if(!process.env.DATABASE_URL) throw new Error("Database is not configured");
  return globalDb.db??=(new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:5000,max:5})}));
}
