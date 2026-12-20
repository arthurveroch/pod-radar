import { Incidents } from "@/components/incidents/Incidents";
import {getDemo} from "@/models/demo";
export default async function Page(){const data=getDemo();return <Incidents data={data} demo/>;}
