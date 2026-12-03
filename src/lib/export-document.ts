import { Document, Paragraph, Packer, TextRun } from "docx";
import { documentLines } from "./document-style";
export async function exportDocument(text:string, template:string, pdf:boolean, filename:string) {
  const lines=documentLines(text);
  const modern=template==="Modern";
  let bytes:Uint8Array;
  if (pdf) {
    const {default:Printer}=await import("pdfmake");
    const {default:fontFiles}=await import("pdfmake/build/vfs_fonts");
    const font=(name:string)=>Buffer.from(fontFiles[name],"base64");
    const printer=new Printer({Roboto:{normal:font("Roboto-Regular.ttf"),bold:font("Roboto-Medium.ttf"),italics:font("Roboto-Italic.ttf"),bolditalics:font("Roboto-MediumItalic.ttf")}});
    const stream=printer.createPdfKitDocument({pageSize:"A4",pageMargins:[48,48,48,48], defaultStyle:{font:"Roboto",fontSize:11},
      content:lines.map(l=>({text:l.text || " ",bold:l.heading,fontSize:l.heading ? (modern?16:13) : 11,color:l.heading && modern ? "#17665e":"#172222",margin:[0,l.heading ? 8:0,0,3],pageBreak:l.newPage?"before":undefined}))});
    const chunks:Buffer[]=[];
    bytes=await new Promise<Buffer>((resolve,reject)=>{stream.on("data",(c:Buffer)=>chunks.push(c));stream.on("end",()=>resolve(Buffer.concat(chunks)));stream.on("error",reject);stream.end();});
  } else {
    bytes=await Packer.toBuffer(new Document({sections:[{children:lines.map(l=>new Paragraph({
      pageBreakBefore:l.newPage,spacing:{after:60,before:l.heading?150:0},keepNext:l.heading,
      children:[new TextRun({text:l.text,bold:l.heading,size:l.heading?(modern?32:26):22,font:modern?"Calibri":"Cambria",color:l.heading&&modern?"17665E":"172222"})],
    }))}]}));
  }
  return new Response(new Uint8Array(bytes),{headers:{"Content-Type":pdf?"application/pdf":"application/vnd.openxmlformats-officedocument.wordprocessingml.document","Content-Disposition":'attachment; filename="'+filename+(pdf?".pdf":".docx")+'"',"Cache-Control":"private, no-store"}});
}
