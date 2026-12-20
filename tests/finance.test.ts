import {it,expect} from "vitest";
import {getDemo} from "../src/models/demo";
import {metrics} from "../src/services/finance";
it("deduplicates order exposure and keeps partial credits separate",()=>{const data=getDemo();const m=metrics(data);data.incidents.push({...data.incidents[0],id:"duplicate",kind:"other"});expect(metrics(data).grouped.USD.risk).toBe(m.grouped.USD.risk);expect(m.grouped.USD.confirmed).toBe(1800);expect(m.grouped.USD.approved).toBe(2640);expect(m.grouped.USD.requested).toBe(2490);});
it("never sums currencies",()=>{const data=getDemo();data.claims.push({...data.claims[1],id:"eur",currency:"EUR",confirmedMinor:400});const m=metrics(data);expect(m.grouped.USD.confirmed).toBe(1800);expect(m.grouped.EUR.confirmed).toBe(400);});
