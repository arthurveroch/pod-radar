import { Claims } from "@/components/claims/Claims";
import {getDemo} from "@/models/demo";
export default async function Page({searchParams}:{searchParams:Promise<{claim?:string}>}){const data=getDemo();return <Claims data={data} demo initialId={(await searchParams).claim}/>;}
