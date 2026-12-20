import {test,expect} from "@playwright/test";
test("visitor opens real demo, filters incidents, reviews refund totals",async({page})=>{
 await page.goto("/");
 await expect(page.getByRole("heading",{name:"Stop losing money on problematic POD orders."})).toBeVisible();
 await page.getByRole("link",{name:"Explore the demo"}).click();
 await expect(page.getByText("Demo workspace — illustrative data only. No live orders or refunds.")).toBeVisible();
 await page.getByRole("link",{name:"Incidents",exact:true}).click();
 await page.getByLabel("Priority",{exact:true}).selectOption("critical");
 await expect(page.getByRole("row")).toHaveCount(3);
 await page.getByRole("link",{name:"Review",exact:true}).first().click();
 await expect(page.getByRole("heading",{name:"Why this was flagged"})).toBeVisible();
 await page.getByRole("link",{name:"Refunds",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Confirmed refunds"})).toBeVisible().catch(async()=>{await expect(page.getByText("Confirmed refunds",{exact:true})).toBeVisible();});
});
