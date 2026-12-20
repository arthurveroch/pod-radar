import "dotenv/config";
import {configurationIssues} from "../src/lib/config-check";
const mode=process.argv.includes("--production")?"production":"staging";
const issues=configurationIssues(process.env,mode);
if(issues.length){console.error("Configuration is not ready:\n"+issues.map(x=>"- "+x).join("\n"));process.exitCode=1;}else console.log(mode+" configuration checks passed (no external calls).");
