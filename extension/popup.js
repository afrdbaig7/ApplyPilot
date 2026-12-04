const form=document.querySelector("form");
const status=document.querySelector("[role=status]");
chrome.storage.local.get("profile").then(({profile})=>{
 for(const [key,value] of Object.entries(profile??{})){const input=form.elements.namedItem(key);if(input)input.value=value;}
});
form.addEventListener("submit",async event=>{
 event.preventDefault();const profile=Object.fromEntries(new FormData(form));
 const answers={};
 for(const row of String(profile.answers).split("\n").filter(s=>s.trim())){
   const split=row.indexOf("=");if(split<1){status.textContent="Enter each custom answer as Question = Answer.";return;}
   answers[row.slice(0,split).trim().toLowerCase()]=row.slice(split+1).trim();
 }
 try{
   await chrome.storage.local.set({profile});const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
   const file=document.getElementById("resume-file").files[0];
   if(file && file.size>5*1024*1024){status.textContent="Choose a resume under 5 MB.";return;}
   const attachment=file ? await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({data:reader.result.split(",")[1],name:file.name,type:file.type});reader.onerror=reject;reader.readAsDataURL(file);}) : null;
   const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id},args:[profile,answers,attachment],func:(details,custom,file)=>{
     const normalize=s=>s.trim().toLowerCase().replace(/[_*-]/g," ").replace(/\s+/g," ").trim();
     const names={"first name":"given-name","last name":"family-name","full name":"name","email address":"email","phone number":"tel","phone":"tel","city":"address-level2","current company":"organization","current employer":"organization","job title":"organization-title","linkedin":"linkedin","linkedin profile":"linkedin","portfolio":"url","website":"url"};
     let count=0;
     for(const input of document.querySelectorAll("input,textarea,select")){
       if(input.value||input.disabled||input.readOnly||!input.getClientRects().length)continue;
       if(input.tagName==="INPUT"&&!["text","email","tel","url","search"].includes(input.type))continue;
       const caption=input.labels?.[0]?.cloneNode(true);
       caption?.querySelectorAll("input,textarea,select").forEach(control=>control.remove());
       const label=normalize(caption?.textContent||input.getAttribute("aria-label")||input.name);
       const key=(input.autocomplete||"").split(" ").at(-1);
       let value=custom[label]||details[key]||details[names[label]]||details[label]||(["email","tel","url"].includes(input.type)?details[input.type]:"");
       if(!value||typeof value!=="string"||label==="answers")continue;
       if(input.tagName==="SELECT"){const option=[...input.options].find(o=>normalize(o.text)===normalize(value)||o.value===value);if(!option)continue;value=option.value;}
       const proto=input.tagName==="SELECT"?HTMLSelectElement.prototype:input.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
       Object.getOwnPropertyDescriptor(proto,"value").set.call(input,value);
       input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));count++;
     }
     if(file){
       const input=[...document.querySelectorAll('input[type="file"]')].find(el=>!el.disabled&&!el.files.length&&/resume|curriculum vitae|\bcv\b/i.test([el.name,el.id,el.getAttribute("aria-label"),el.labels?.[0]?.textContent].join(" ")));
       if(input){const dt=new DataTransfer();const bytes=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0));dt.items.add(new File([bytes],file.name,{type:file.type}));input.files=dt.files;input.dispatchEvent(new Event("change",{bubbles:true}));count++;}
     }
     return count;
   }});
   status.textContent=result.result+" fields filled. Review this page, then repeat on the next step.";
 }catch{status.textContent="Open the employer form in a regular browser tab and try again.";}
});

document.getElementById("learn").addEventListener("click",async()=>{
 try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>{
    const found={};
    const allowed=["given-name","family-name","name","email","tel","address-level2","organization","organization-title","url"];
    for(const input of document.querySelectorAll("input")){
      const key=input.autocomplete.split(" ").at(-1)||input.type;
      if(allowed.includes(key)&&["text","email","tel","url"].includes(input.type)&&input.getClientRects().length&&input.value)found[key]=input.value;
    }
    return found;
  }});
  for(const [name,value] of Object.entries(result.result??{})){const field=form.elements.namedItem(name);if(field&&!field.value)field.value=value;}
  status.textContent="Review these details. Fill this page saves your profile.";
 }catch{status.textContent="Open an employer form and try again.";}
});
