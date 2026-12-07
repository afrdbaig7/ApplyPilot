import {test,expect} from "@playwright/test";
import {PrismaClient} from "@prisma/client";
import {randomUUID} from "node:crypto";
test("public landing, login gate and return to selected tool",async({page})=>{
 const db=new PrismaClient(),email=randomUUID()+"@example.test";
 try{
  await page.goto("/");
  await expect(page).toHaveURL("http://localhost:3000/");
  await expect(page.locator("#how")).toBeAttached();
  await expect(page.locator("#features")).toBeAttached();
  await expect(page.locator("#pricing")).toBeAttached();
  await expect(page.locator("#ats")).toBeAttached();
  await page.locator("main a[href='/enter/ats']").first().click();
  await expect(page).toHaveURL(/login\?next=ats/);
  await page.getByRole("link",{name:/Create an account/}).click();
  await page.waitForURL("**/signup?next=ats");
  await page.getByLabel("Email",{exact:true}).fill(email);
  await page.getByLabel("Password",{exact:true}).fill(randomUUID());
  await page.getByRole("button",{name:"Create account",exact:true}).click();
  await expect(page).toHaveURL(/workspace\/tools#ats/);
  await expect(page.getByLabel("Upload resume for ATS check")).toBeVisible();
  await page.goto("/");await expect(page.getByRole("link",{name:"My workspace"}).first()).toBeVisible();
 }finally{await db.user.deleteMany({where:{email}});await db.$disconnect();}
});

test("signup and login keep the homepage design and return to the signed-in landing",async({page})=>{
 const db=new PrismaClient(), email=randomUUID()+"@example.test", password=randomUUID();
 try {
   await page.goto("/");
   const headline=await page.locator("main h1").innerText();
   await page.getByRole("link",{name:"Sign up",exact:true}).first().click();
   const dialog=page.getByRole("dialog");
   await expect(dialog).toBeVisible();
   await expect(page.locator("main h1")).toHaveText(headline,{useInnerText:true});
   await page.keyboard.press("Escape");
   await expect(page).toHaveURL("http://localhost:3000/");
   await page.goto("/signup");
   await dialog.getByLabel("Email",{exact:true}).fill(email);
   await dialog.getByLabel("Password",{exact:true}).fill(password);
   await dialog.getByRole("button",{name:"Create account",exact:true}).click();
   await expect(page).toHaveURL("http://localhost:3000/");
   await page.getByRole("link",{name:"My workspace",exact:true}).first().click();
   await page.waitForURL("**/workspace");
   await page.waitForLoadState("networkidle");
   await page.getByRole("button",{name:"Log out"}).click();
   await page.waitForURL("**/");
   await page.goto("/login");
   await dialog.getByLabel("Email",{exact:true}).fill(email);
   await dialog.getByLabel("Password",{exact:true}).fill(password);
   await dialog.getByRole("button",{name:"Log in",exact:true}).click();
   await expect(page).toHaveURL("http://localhost:3000/");
   await expect(page.locator("main h1")).toHaveText(headline,{useInnerText:true});
 } finally {await db.user.deleteMany({where:{email}});await db.$disconnect();}
});

test("landing funnel runs ATS readiness check, links to signup, has no dead anchors, and downloads extension", async ({ page }) => {
  await page.goto("/");

  for (const removedId of ["#apply", "#ghost", "#salary", "#ablab", "#streaks", "#tailor"]) {
    await expect(page.locator(removedId)).toHaveCount(0);
    await expect(page.locator(`a[href*="${removedId}"]`)).toHaveCount(0);
  }

  const deadHashes = await page.evaluate(() => {
    const missing: string[] = [];
    for (const anchor of Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))) {
      const hash = anchor.getAttribute("href");
      if (!hash || hash === "#") continue;
      if (!document.getElementById(hash.slice(1))) missing.push(hash);
    }
    return missing;
  });
  expect(deadHashes).toEqual([]);

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Add to Chrome — free" }).first().click(),
  ]);
  expect(download.suggestedFilename()).toBe("applypilot-form-filler.zip");

  const ats = page.locator("#ats");
  await ats.getByLabel("Upload resume for ATS check").setInputFiles({
    name: "asha_resume.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Asha Nair\nasha@example.test\n\nExperience\n- Managed 14 stores and cut SLA misses by 30% in 2024\n\nSkills\nOperations, SQL"),
  });
  await expect(ats.getByText("Resume writing score")).toBeVisible();
  const cta = ats.getByRole("link", { name: "Create free account" });
  await expect(cta).toHaveAttribute("href", "/signup?next=workspace");
  await cta.click();
  await expect(page).toHaveURL(/\/signup\?next=workspace/);
});
