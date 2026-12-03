import {unzipSync,zipSync,strFromU8,strToU8} from "fflate";
const ns="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
export function openWord(bytes:Uint8Array){
 if(bytes.length>5*1024*1024)throw Error("Use a Word file under 5 MB.");
 let total=0;
 const files=unzipSync(bytes,{filter(entry){ total+=entry.originalSize;if(total>32_000_000)throw Error("Document contents exceed the import limit.");return true;}});
 if(!files["word/document.xml"])throw Error("Choose a DOCX file.");
 const xml=new DOMParser().parseFromString(strFromU8(files["word/document.xml"]),"application/xml");
 if(xml.querySelector("parsererror"))throw Error("The document is unreadable.");
 const paragraphs=Array.from(xml.getElementsByTagNameNS(ns,"p")).map(p=>Array.from(p.getElementsByTagNameNS(ns,"t")).filter(t=>t.closest("p")===p || closestParagraph(t)===p)).filter(nodes=>nodes.length);
 function closestParagraph(node:Element){let parent=node.parentElement;while(parent&&!(parent.namespaceURI===ns&&parent.localName==="p"))parent=parent.parentElement;return parent;}
 const original=paragraphs.map(nodes=>nodes.map(n=>n.textContent??"").join(""));
 return {original,export(values:string[]){
   if(values.length!==original.length)throw Error("Paragraph count changed.");
   const copy=xml.cloneNode(true) as Document;
   const copies=Array.from(copy.getElementsByTagNameNS(ns,"t"));const originals=Array.from(xml.getElementsByTagNameNS(ns,"t"));
   const indexes=new Map(originals.map((n,i)=>[n,i]));
   paragraphs.forEach((nodes,i)=>{
    if(values[i]===original[i])return;
    let prefix=0,end=original[i].length, tail=values[i].length;
    while(prefix<end&&prefix<tail&&original[i][prefix]===values[i][prefix])prefix++;
    while(end>prefix&&tail>prefix&&original[i][end-1]===values[i][tail-1]){end--;tail--;}
    let offset=0,inserted=false;
    for(const node of nodes){
      const source=node.textContent??"";const start=offset;offset+=source.length;
      if(offset<prefix||start>end)continue;
      const replacement=inserted?"":values[i].slice(prefix,tail);inserted=true;
      const target=copies[indexes.get(node)!];target.textContent=source.slice(0,Math.max(0,prefix-start))+replacement+source.slice(Math.max(0,end-start));
      target.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");
    }
   });
   return new Blob([new Uint8Array(zipSync({...files,"word/document.xml":strToU8(new XMLSerializer().serializeToString(copy))}))],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
 }};
}
