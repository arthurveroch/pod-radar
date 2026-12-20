import "dotenv/config";
import {runJobs} from "../services/jobs";
runJobs().then(result=>{console.log("Jobs completed",result);process.exit(0);}).catch(()=>{console.error("Job run failed");process.exit(1);});
