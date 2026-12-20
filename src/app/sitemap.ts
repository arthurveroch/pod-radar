import type {MetadataRoute} from "next";
export default function sitemap():MetadataRoute.Sitemap{const base=process.env.APP_URL||"http://localhost:3000";return ["/","/pricing","/free-order-audit","/integrations/printify","/blog","/contact","/privacy","/terms","/demo"].map(path=>({url:base+path}));}
