import {test,expect} from "@playwright/test";
import {PrismaClient} from "@prisma/client";
import {randomUUID} from "node:crypto";
test("public landing, login gate and return to selected tool",async({page})=>{
 const db=new PrismaClient(),email=randomUUID()+"@example.test";
 try{
  await page.goto("/");
  await expect(page).toHaveURL("http://localhost:3000/");
  await expect(page.locator("#how")).toBeAttached();
  await expect(page.locator("#apply")).toBeAttached();
  await expect(page.locator("#tailor")).toBeAttached();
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

test("apply wizard completes role, details, real resume upload, and send steps on #apply",async({page})=>{
  await page.goto("/#apply");
  const apply = page.locator("#apply");
  await apply.getByRole("button", { name: /Operations Manager/ }).click();
  await apply.getByRole("button", { name: "Continue Application" }).click();
  await apply.getByPlaceholder("Aditi Rao").fill("Asha Nair");
  await apply.getByPlaceholder("aditi.rao@example.com").fill("asha@example.test");
  await apply.getByRole("button", { name: "Continue Application" }).click();
  await apply.getByLabel("Upload your resume").setInputFiles({ name: "asha_resume.txt", mimeType: "text/plain", buffer: Buffer.from("Experience\nManaged 14 stores and cut SLA misses by 30%") });
  await expect(apply.getByText("asha_resume.txt")).toBeVisible();
  await apply.getByRole("button", { name: "Draft it with ApplyPilot" }).click();
  await expect(apply.getByLabel("Why this company")).toHaveValue(/Marigold/, { timeout: 6000 });
  await apply.getByRole("button", { name: "Continue Application" }).click();
  await apply.getByLabel("Confirm accuracy").click();
  await apply.getByRole("button", { name: "Send application" }).click();
  await expect(apply.getByText("Application sent — Operations Manager.")).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Add to Chrome — free" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("applypilot-form-filler.zip");
});
