import { Document, Packer, Paragraph, TextRun, BorderStyle } from "docx";
import { documentLines, orderSectionsForFresher } from "./document-style";

type FitTier = {
  bodyFontSize: number;
  headingFontSize: number;
  nameFontSize: number;
  lineHeight: number;
  marginH: number;
  marginV: number;
  headingTopMargin: number;
  lineBottomMargin: number;
};

const FIT_TIERS: FitTier[] = [
  { bodyFontSize: 10.5, headingFontSize: 12.5, nameFontSize: 18, lineHeight: 1.25, marginH: 46, marginV: 44, headingTopMargin: 10, lineBottomMargin: 2 },
  { bodyFontSize: 10, headingFontSize: 12, nameFontSize: 17, lineHeight: 1.18, marginH: 40, marginV: 36, headingTopMargin: 8, lineBottomMargin: 1.5 },
  { bodyFontSize: 9.5, headingFontSize: 11.5, nameFontSize: 16, lineHeight: 1.14, marginH: 34, marginV: 30, headingTopMargin: 6, lineBottomMargin: 1 },
  { bodyFontSize: 9, headingFontSize: 11, nameFontSize: 15, lineHeight: 1.1, marginH: 28, marginV: 26, headingTopMargin: 5, lineBottomMargin: 0.5 },
];

export function findLongestSections(text: string): string[] {
  const lines = documentLines(text);
  const totals = new Map<string, number>();
  let current = "Header / Summary";

  for (const l of lines) {
    if (l.heading) {
      current = l.text.trim().replace(/:$/, "");
    } else if (l.text.trim()) {
      totals.set(current, (totals.get(current) ?? 0) + l.text.length);
    }
  }

  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([name]) => name);
}

function countPdfPages(pdfBuffer: Buffer): number {
  const matches = pdfBuffer.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g);
  return Math.max(1, matches?.length ?? 1);
}

export async function renderResumePdf(text: string, template: string) {
  const preparedText = template === "Fresher" ? orderSectionsForFresher(text) : text;
  const lines = documentLines(preparedText);
  const modern = template === "Modern" || template === "Fresher";
  const accentColor = template === "Fresher" ? "#1d4ed8" : modern ? "#17665e" : "#172222";
  const hasExplicitPageBreak = preparedText.includes("\f");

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

  const tiers = hasExplicitPageBreak ? [FIT_TIERS[0]] : FIT_TIERS;
  let lastBytes: Buffer = Buffer.alloc(0);
  let lastPages = 1;

  for (const tier of tiers) {
    const headingSize = modern ? tier.headingFontSize + 1 : tier.headingFontSize;
    const content = lines.map((l, idx) => {
      const isBullet = /^[-*•]\s+/.test(l.text);
      const isName = idx === 0 && !l.heading && l.text.length < 70;
      return {
        text: isBullet ? `•  ${l.text.replace(/^[-*•]\s+/, "")}` : l.text || " ",
        bold: l.heading || isName,
        fontSize: isName ? tier.nameFontSize : l.heading ? headingSize : tier.bodyFontSize,
        color: l.heading ? accentColor : "#172222",
        margin: [
          isBullet ? 12 : 0,
          l.heading ? tier.headingTopMargin : isName ? 0 : 1,
          0,
          isName ? 4 : tier.lineBottomMargin,
        ] as [number, number, number, number],
        pageBreak: l.newPage ? ("before" as const) : undefined,
      };
    });

    const stream = printer.createPdfKitDocument({
      pageSize: "A4",
      pageMargins: [tier.marginH, tier.marginV, tier.marginH, tier.marginV],
      defaultStyle: { font: "Roboto", fontSize: tier.bodyFontSize, lineHeight: tier.lineHeight },
      content,
    });

    const chunks: Buffer[] = [];
    const bytes = await new Promise<Buffer>((resolve, reject) => {
      stream.on("data", (c: Buffer) => chunks.push(c));
      stream.on("end", () => resolve(Buffer.concat(chunks)));
      stream.on("error", reject);
      stream.end();
    });

    const pageCount = countPdfPages(bytes);
    lastBytes = bytes;
    lastPages = pageCount;
    if (pageCount <= 1) break;
  }

  const trimAdvice =
    lastPages > 1 && !hasExplicitPageBreak
      ? `Exceeds 1 page (${lastPages} pages) at 9pt floor. Longest sections: ${findLongestSections(preparedText).join(", ")}.`
      : "";

  return { bytes: new Uint8Array(lastBytes), pageCount: lastPages, trimAdvice };
}

export async function exportDocument(text: string, template: string, pdf: boolean, filename: string) {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]+/g, "-") || "resume";

  if (pdf) {
    const rendered = await renderResumePdf(text, template);
    return new Response(new Uint8Array(rendered.bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeName}.pdf"`,
        "Cache-Control": "private, no-store",
        "X-ApplyPilot-Page-Count": String(rendered.pageCount),
        ...(rendered.trimAdvice ? { "X-ApplyPilot-Trim-Advice": rendered.trimAdvice } : {}),
      },
    });
  }

  const preparedText = template === "Fresher" ? orderSectionsForFresher(text) : text;
  const lines = documentLines(preparedText);
  const modern = template === "Modern" || template === "Fresher";
  const accentHex = template === "Fresher" ? "1D4ED8" : "17665E";

  const bytes = await Packer.toBuffer(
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
                  ? { bottom: { color: accentHex, size: 6, style: BorderStyle.SINGLE, space: 2 } }
                  : undefined,
              children: [
                new TextRun({
                  text: isBullet ? l.text.replace(/^[-*•]\s+/, "") : l.text,
                  bold: l.heading || isName,
                  size: isName ? 34 : l.heading ? (modern ? 28 : 24) : 21,
                  font: modern ? "Calibri" : "Cambria",
                  color: l.heading && modern ? accentHex : "172222",
                }),
              ],
            });
          }),
        },
      ],
    }),
  );

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${safeName}.docx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
