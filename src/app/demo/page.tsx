import { Overview } from "@/components/overview/Overview";
import {getDemo} from "@/models/demo";
export default async function Page(){const data=getDemo();return <Overview data={data} demo/>;}
