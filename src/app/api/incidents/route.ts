import {dashboard} from "@/controllers/dashboard-controller";
export const GET=(request:Request)=>dashboard(request,"incidents");
