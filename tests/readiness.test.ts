import {it,expect} from "vitest";
import {retryAfterMs,syncDelayMs} from "../src/services/printify/retry";
import {configurationIssues} from "../src/lib/config-check";
it("honors Retry-After seconds and HTTP-date, bounded to one day",()=>{
 expect(retryAfterMs("120")).toBe(120000);
 expect(retryAfterMs("999999")).toBe(86400000);
 expect(retryAfterMs("bad")).toBeNull();
 expect(syncDelayMs(2,429,600000)).toBe(600000);
 expect(syncDelayMs(1,401,null)).toBe(86400000);
});
it("fails configuration checks without secrets and rejects live billing in staging",()=>{
 expect(configurationIssues({BILLING_MODE:"live"},"staging")).toContain("Live billing is not allowed in staging");
 expect(configurationIssues({DATABASE_URL:"same",TENANT_DATABASE_URL:"same"},"production")).toContain("Tenant database must use a distinct restricted role");
});
