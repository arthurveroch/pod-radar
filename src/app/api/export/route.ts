import {exportWorkspace} from "@/controllers/export-controller";
export async function POST(r:Request){
 const res=await exportWorkspace(r);
 if(res.ok)res.headers.set("Content-Disposition","attachment; filename=pod-radar-export.json");
 return res;
}
