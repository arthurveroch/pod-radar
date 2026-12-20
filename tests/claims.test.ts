import {it,expect} from "vitest";
import {approvalValid,draftInvestigation,payloadHash} from "../src/services/claim-draft";
it("binds approval to the exact content and expires",()=>{const message="Investigate order";const time=new Date();expect(approvalValid(message,payloadHash(message),time,time)).toBe(true);expect(approvalValid(message+" changed",payloadHash(message),time,time)).toBe(false);expect(approvalValid(message,payloadHash(message),new Date(+time-86400001),time)).toBe(false);expect(approvalValid(message,null,time,time)).toBe(false);});
it("does not promise a refund",()=>expect(draftInvestigation("#1","No tracking reported")).toContain("If compensation is available"));
