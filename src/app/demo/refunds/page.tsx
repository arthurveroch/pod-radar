import { Refunds } from "@/components/refunds/Refunds";
import {getDemo} from "@/models/demo";
export default async function Page(){const data=getDemo();return <Refunds data={data} demo/>;}
