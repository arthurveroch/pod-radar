import {api} from "@/lib/http";
import {loadDashboard} from "@/models/dashboard";
import {metrics} from "@/services/finance";
export function dashboard(request:Request,section?:"orders"|"incidents"|"claims"|"refunds"){return api(request,async({workspace})=>{const data=await loadDashboard(workspace.id);return section==="refunds"?metrics(data):section?data[section]:data;});}
