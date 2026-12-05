import { Document, Packer, Paragraph, TextRun, BorderStyle } from "docx";
import { documentLines } from "./document-style";

export async function exportDocument(text: string, template: string, pdf: boolean, filename: string) {
  const lines = documentLines(text);
  const modern = template === "Modern";
  const safeName = filename.replace(/[^a-zA-Z0-9._-]+/g, "-") || "resume";

  let bytes: Uint8Array;
  if (pdf) {
    const { default: Printer } = await import("pdfmake");
    const { default: fontFiles } = await import("pdfmake/build/vfs_fonts");
    const font = (name: string) => Buffer.from(fontFiles[name], "base64");
    const printer = new Printer({
      Roboto: {
        normal: font("Roboto-Regular.ttf"),
        bold: font("Roboto-Medium.ttf"),
        italics: font("Roboto-Italic.ttf"),
        bolditalics: font("Roboto-MediumItalic.ttf"),
      },
    });

    const content = lines.map((l, idx) => {
      const isBullet = /^[-*•]\s+/.test(l.text);
      const isName = idx === 0 && !l.heading && l.text.length < 70;
      return {
        text: isBullet ? `•  ${l.text.replace(/^[-*•]\s+/, "")}` : l.text || " ",
        bold: l.heading || isName,
        fontSize: isName ? 18 : l.heading ? (modern ? 14 : 12.5) : 10.5,
        color: l.heading && modern ? "#17665e" : "#172222",
        margin: [isBullet ? 12 : 0, l.heading ? 10 : isName ? 0 : 1, 0, isName ? 4 : 2] as [
          number,
          number,
          number,
          number,
        ],
        pageBreak: l.newPage ? ("before" as const) : undefined,
      };
    });

    const stream = printer.createPdfKitDocument({
      pageSize: "A4",
      pageMargins: [46, 44, 46, 44],
      defaultStyle: { font: "Roboto", fontSize: 10.5, lineHeight: 1.25 },
      content,
    });
    const chunks: Buffer[] = [];
    bytes = await new Promise<Buffer>((resolve, reject) => {
      stream.on("data", (c: Buffer) => chunks.push(c));
      stream.on("end", () => resolve(Buffer.concat(chunks)));
      stream.on("error", reject);
      stream.end();
    });
  } else {
    bytes = await Packer.toBuffer(
      new Document({
        sections: [
          {
            children: lines.map((l, idx) => {
              const isBullet = /^[-*•]\s+/.test(l.text);
              const isName = idx === 0 && !l.heading && l.text.length < 70;
              return new Paragraph({
                pageBreakBefore: l.newPage,
                spacing: { after: isName ? 80 : 50, before: l.heading ? 160 : 0 },
                keepNext: l.heading,
                bullet: isBullet ? { level: 0 } : undefined,
                border:
                  l.heading && modern
                    ? { bottom: { color: "17665E", size: 6, style: BorderStyle.SINGLE, space: 2 } }
                    : undefined,
                children: [
                  new TextRun({
                    text: isBullet ? l.text.replace(/^[-*•]\s+/, "") : l.text,
                    bold: l.heading || isName,
                    size: isName ? 34 : l.heading ? (modern ? 28 : 24) : 21,
                    font: modern ? "Calibri" : "Cambria",
                    color: l.heading && modern ? "17665E" : "172222",
                  }),
                ],
              });
            }),
          },
        ],
      })
    );
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": pdf
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${safeName}${pdf ? ".pdf" : ".docx"}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
