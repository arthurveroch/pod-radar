import {test,expect} from "@playwright/test";
test("mobile visitor can navigate demo and audit CTA",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  await expect(page.getByRole("link",{name:"Explore the demo"})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
  await page.getByRole("link",{name:"Explore the demo"}).click();
  await expect(page.getByRole("heading",{name:"Overview"})).toBeVisible();
  await page.getByRole("link",{name:"Incidents",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Incidents"})).toBeVisible();
});
