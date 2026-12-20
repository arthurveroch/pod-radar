import {createHash} from "node:crypto";
export function draftInvestigation(label:string,evidence:string){return `Hello Printify Support,\n\nI'm requesting an investigation regarding order ${label}. ${evidence}\n\nCould you please confirm its current status and any applicable next steps? If compensation is available under your current policies, please let me know the options.\n\nThank you.`;}
export const payloadHash=(message:string)=>createHash("sha256").update(message,"utf8").digest("hex");
export function approvalValid(message:string,hash:string|null,approvedAt:Date|null,now=new Date()){return !!hash && hash===payloadHash(message) && !!approvedAt && now.getTime()-approvedAt.getTime()>=0 && now.getTime()-approvedAt.getTime()<=86400000;}
