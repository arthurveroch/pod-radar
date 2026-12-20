import {describe,it,expect} from "vitest";
import {businessDays,evaluate} from "../src/services/rules";
import type {NormalizedOrder} from "../src/models/order";
const now=new Date("2026-12-18T12:00:00Z");
const base:NormalizedOrder={externalId:"x",label:"#x",provider:null,status:"production",sourceStatus:"in-production",createdAt:now,productionAt:now,shippedAt:null,statusSince:null,observedAt:now,costMinor:100,currency:"USD",tracking:null,carrier:null,items:[]};
describe("deterministic incident engine",()=>{
 it("excludes weekends",()=>expect(businessDays(new Date("2026-12-11T12:00:00Z"),new Date("2026-12-14T12:00:00Z"))).toBe(1));
 it("does not flag normal orders or missing dates",()=>{expect(evaluate(base,now)).toEqual([]);expect(evaluate({...base,productionAt:null},now)).toEqual([]);});
 it("escalates the same incident kind",()=>{const warning=evaluate({...base,productionAt:new Date("2026-12-04")},now)[0];const critical=evaluate({...base,productionAt:new Date("2026-11-25")},now)[0];expect(warning.code).toBe("INC-001");expect(critical.code).toBe("INC-002");expect(warning.kind).toBe(critical.kind);});
 it("never flags unknown status",()=>expect(evaluate({...base,status:"unknown",productionAt:new Date("2025-01-01")},now)).toEqual([]));
 it("detects explicit production errors",()=>expect(evaluate({...base,status:"error"},now)[0].code).toBe("INC-003"));
 it("does not treat missing tracking as lost",()=>expect(evaluate({...base,status:"shipped",shippedAt:new Date("2026-12-11")},now)[0].evidence).toContain("not proof of loss"));
});
