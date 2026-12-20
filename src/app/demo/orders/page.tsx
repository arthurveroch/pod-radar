import { Orders } from "@/components/orders/Orders";
import {getDemo} from "@/models/demo";
export default async function Page(){const data=getDemo();return <Orders data={data}/>;}
