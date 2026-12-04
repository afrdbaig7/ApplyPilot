import {test,expect} from "@playwright/test";
import {Document,Paragraph,Table,TableRow,TableCell,Packer,TextRun} from "docx";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {unzipSync,strFromU8} from "fflate";
import {PrismaClient} from "@prisma/client";
test("career notes and original-design Word editing",async({page})=>{
 const db=new PrismaClient();const email=randomUUID()+"@example.test";
 try{
  await page.goto("/signup?next=workspace");await page.getByLabel("Email",{exact:true}).fill(email);await page.getByLabel("Password",{exact:true}).fill(randomUUID());
  await page.getByRole("button",{name:"Create account",exact:true}).click();
  await page.getByText("Build from notes or pasted LinkedIn profile").click();
  await page.getByLabel("Career notes").fill("Profile: Ana\nExperience: Built SQL reports\nEducation: BSc");
  await page.getByRole("button",{name:"Organize notes"}).click();await page.getByRole("button",{name:"Use this draft in editor"}).click();
  await expect(page.getByRole("textbox",{name:"Resume text",exact:true})).toHaveValue(/Education\nBSc/);
  const file=await Packer.toBuffer(new Document({sections:[{children:[new Table({rows:[new TableRow({children:[new TableCell({children:[new Paragraph({children:[new TextRun({text:"Built reports",bold:true,color:"245545"})]})]})]})]})]}]}));
  await page.getByLabel("Original Word file").setInputFiles({name:"styled.docx",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",buffer:file});
  await page.getByRole("textbox",{name:"Paragraph 1",exact:true}).fill("Built SQL reports");
  const download=page.waitForEvent("download");await page.getByRole("button",{name:"Download original-design Word"}).click();
  const zip=unzipSync(await readFile((await (await download).path())!));const original=unzipSync(file);
  for(const key of Object.keys(original).filter(k=>k!=="word/document.xml"))expect(Buffer.from(zip[key]).equals(Buffer.from(original[key]))).toBeTruthy();
  const xml=strFromU8(zip["word/document.xml"]);expect(xml).toContain("Built SQL reports");expect(xml).toContain("<w:tbl>");expect(xml).toContain("245545");
 }finally{await db.user.deleteMany({where:{email}});await db.$disconnect();}
});
