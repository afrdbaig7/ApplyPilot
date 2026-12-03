import { unzipSync, strFromU8 } from "fflate";
export async function importResume(file: File): Promise<string> {
  if (!file.size || file.size > 5 * 1024 * 1024) throw Error("Choose a document between 1 byte and 5 MB.");
  const extension = file.name.split(".").pop()?.toLowerCase();
  let text: string;
  if (extension === "pdf") {
    const { readPdf } = await import("@/app/workspace/document-actions");
    const result = await readPdf(file);
    if ("error" in result) throw Error(result.error);
    text = result.text;
  } else if (extension === "docx") {
    const xml = unzipSync(new Uint8Array(await file.arrayBuffer()), {filter(entry) {
      if (entry.name !== "word/document.xml") return false;
      if (entry.originalSize > 4_000_000) throw Error("The document is too large to import.");
      return true;
    }})["word/document.xml"];
    if (!xml) throw Error("Choose a valid Word document.");
    const doc = new DOMParser().parseFromString(strFromU8(xml), "application/xml");
    if (doc.querySelector("parsererror")) throw Error("The Word document could not be read.");
    const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    text = Array.from(doc.getElementsByTagNameNS(ns, "p")).map(p => {
      const parts = Array.from(p.getElementsByTagNameNS(ns, "*")).map(n => {
        if (n.localName === "t") return n.textContent;
        if (n.localName === "tab") return "\t";
        if (n.localName === "br") return n.getAttributeNS(ns, "type") === "page" ? "\f" : "\n";
        return "";
      });
      const bullet = p.getElementsByTagNameNS(ns, "numPr").length ? "• " : "";
      return bullet + parts.join("");
    }).join("\n");
  } else if (extension === "txt") text = await file.text();
  else throw Error("Choose a PDF, DOCX or TXT file.");
  if (!text.trim() || text.includes("\0")) throw Error("No readable text found. Use a text-based file or paste your resume.");
  if (text.length > 50000) throw Error("Use a resume under 50,000 characters.");
  return text.trim();
}
