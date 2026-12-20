import {dashboard} from "@/controllers/dashboard-controller";
import {mutateClaim} from "@/controllers/claim-controller";
export const GET=(r:Request)=>dashboard(r,"claims");
export const POST=mutateClaim;
