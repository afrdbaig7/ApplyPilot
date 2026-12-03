"use client";
const scripts=new Map<string,Promise<void>>();
function load(src:string){
 if(!scripts.has(src))scripts.set(src,new Promise<void>((resolve,reject)=>{const tag=document.createElement("script");tag.src=src;tag.onload=()=>resolve();tag.onerror=()=>{scripts.delete(src);reject(Error("Google could not load. Please retry."));};document.head.appendChild(tag);}));
 return scripts.get(src)!;
}
export async function driveToken(clientId:string){
 await load("https://accounts.google.com/gsi/client");
 return new Promise<string>((resolve,reject)=>{
 const api=(window as any).google.accounts.oauth2;
 api.initTokenClient({client_id:clientId,scope:"https://www.googleapis.com/auth/drive.file",callback:(r:{access_token?:string})=>r.access_token?resolve(r.access_token):reject(Error("Google Drive access was declined.")),error_callback:()=>reject(Error("Google authorization was closed."))}).requestAccessToken();
 });
}
export async function selectGoogleDoc(token:string,key:string,project:string){
 await load("https://apis.google.com/js/api.js");
 const w=window as any;await new Promise<void>((ok,fail)=>w.gapi.load("picker",{callback:ok,onerror:fail}));
 const id=await new Promise<string>((ok,fail)=>new w.google.picker.PickerBuilder().addView(new w.google.picker.DocsView().setMimeTypes("application/vnd.google-apps.document")).setOAuthToken(token).setDeveloperKey(key).setAppId(project).setCallback((r:any)=>{if(r.action==="picked")ok(r.docs[0].id);if(r.action==="cancel")fail(Error("Selection canceled."));}).build().setVisible(true));
 const response=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"/export?mimeType=application%2Fvnd.openxmlformats-officedocument.wordprocessingml.document",{headers:{Authorization:"Bearer "+token}});
 if(!response.ok)throw Error("Google could not export this document.");return new Uint8Array(await response.arrayBuffer());
}
export async function createGoogleDoc(token:string,blob:Blob,name:string){
 const boundary=crypto.randomUUID();
 const body=new Blob(["--"+boundary+"\r\nContent-Type: application/json\r\n\r\n",JSON.stringify({name,mimeType:"application/vnd.google-apps.document"}),"\r\n--"+boundary+"\r\nContent-Type: "+blob.type+"\r\n\r\n",blob,"\r\n--"+boundary+"--"]);
 const res=await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"multipart/related; boundary="+boundary},body});
 if(!res.ok)throw Error("Google could not create the document.");return "https://docs.google.com/document/d/"+encodeURIComponent((await res.json()).id)+"/edit";
}
