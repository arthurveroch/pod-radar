import {it,expect} from "vitest";
import {normalizeOrder,PrintifyAdapter} from "../src/services/printify/adapter";
it("drops PII and leaves unknown status, dates and money unknown",()=>{const order=normalizeOrder({id:"one",status:"unexpected",address_to:{email:"secret@example.test"},created_at:"invalid",line_items:[{cost:200}],total_shipping:100},new Date(),null);expect(order.status).toBe("unknown");expect(order.createdAt).toBeNull();expect(order.costMinor).toBeNull();expect(JSON.stringify(order)).not.toContain("secret@example.test");});
it("does not advertise write capability",()=>expect(new PrintifyAdapter("fake").capabilities().submitClaim).toBe(false));
