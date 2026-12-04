import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
test("the packaged form filler uses approved answers and leaves existing fields alone",async({page})=>{
 const html=await readFile("extension/popup.html","utf8");
 await page.setContent(html.replace('<script src="popup.js"></script>',""));
 await page.evaluate(()=>{
   const target=document.createElement("section");
   target.innerHTML='<label>Current employer<input id="employer"></label><label>Why this role?<textarea id="why"></textarea></label><label>City<select id="city"><option value=""></option><option value="P">Pune</option></select></label><label>Email<input type="email" id="existing" value="keep@example.test"></label><label>Resume<input id="cv" type="file"></label>';
   document.body.append(target);
   (window as any).chrome={storage:{local:{get:async()=>({}),set:async()=>{}}},tabs:{query:async()=>[{id:1}]},scripting:{executeScript:async({func,args}:any)=>[{result:func(...args)}]}};
 });
 await page.addScriptTag({content:await readFile("extension/popup.js","utf8")});
 await page.locator('[name="organization"]').fill("Acme");
 await page.locator('[name="address-level2"]').fill("Pune");
 await page.locator('[name="answers"]').fill("Why this role? = I build reporting tools.");
 await page.locator("#resume-file").setInputFiles({name:"resume.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4")});
 await page.getByRole("button",{name:"Fill this page",exact:true}).click();
 await expect(page.locator("#why")).toHaveValue("I build reporting tools.");await expect(page.locator("#city")).toHaveValue("P");
 await expect(page.locator("#employer")).toHaveValue("Acme");await expect(page.locator("#existing")).toHaveValue("keep@example.test");
 await expect.poll(()=>page.locator("#cv").evaluate((el:any)=>el.files[0]?.name)).toBe("resume.pdf");
});
