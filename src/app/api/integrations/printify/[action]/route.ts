import {integrationAction} from "@/controllers/integration-controller";
export const maxDuration=120;
export const POST=async(r:Request,{params}:{params:Promise<{action:string}>})=>integrationAction(r,(await params).action);
