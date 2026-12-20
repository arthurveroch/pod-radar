import "dotenv/config";
export function configurationIssues(env:Record<string,string|undefined>,mode:"staging"|"production"){
  const issues:string[]=[];
  for(const name of ["DATABASE_URL","TENANT_DATABASE_URL","BETTER_AUTH_URL","APP_URL","BETTER_AUTH_SECRET","RESEND_API_KEY","MAIL_FROM","CONTACT_EMAIL","CRON_SECRET"]){if(!env[name])issues.push(name+" is missing");}
  if(env.BETTER_AUTH_SECRET&&env.BETTER_AUTH_SECRET.length<32)issues.push("BETTER_AUTH_SECRET must be at least 32 characters");
  if(env.CRON_SECRET&&env.CRON_SECRET.length<32)issues.push("CRON_SECRET must be at least 32 characters");
  if(env.DATABASE_URL&&env.DATABASE_URL===env.TENANT_DATABASE_URL)issues.push("Tenant database must use a distinct restricted role");
  try{const a=new URL(env.APP_URL??""),b=new URL(env.BETTER_AUTH_URL??"");if(a.origin!==b.origin||a.pathname!=="/"||b.pathname!=="/"||a.search||b.search||a.hash||b.hash)issues.push("Auth and app URL must be the same bare origin");if(mode==="production"&&a.protocol!=="https:")issues.push("Production requires HTTPS");}catch{issues.push("URLs must be valid");}
  if(env.PRINTIFY_BETA_ENABLED==="true"&&Buffer.from(env.TOKEN_ENCRYPTION_KEY??"","base64").length!==32)issues.push("Token encryption key must decode to 32 bytes");
  if(env.ENABLE_AI_DRAFTS==="true"&&!env.OPENAI_API_KEY)issues.push("AI enabled without API key");
  if(!["disabled","test","live",undefined].includes(env.BILLING_MODE))issues.push("Invalid billing mode");
  if(env.BILLING_MODE==="live"&&mode!=="production")issues.push("Live billing is not allowed in staging");
  if(env.BILLING_MODE==="live"||env.BILLING_MODE==="test"){if(!env.STRIPE_SECRET_KEY?.startsWith("sk_"+env.BILLING_MODE+"_")||!env.STRIPE_WEBHOOK_SECRET||!env.STRIPE_PRICE_ID)issues.push("Stripe keys/price do not match enabled mode");}
  return issues;
}
