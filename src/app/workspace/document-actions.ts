"use server";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { templates } from "@/lib/document-style";
import { checkAndRecordUsage } from "@/lib/usage";

export async function readPdf(file: File): Promise<{ text: string } | { error: string }> {
  const userId = await requireOwner();
  if (!(file instanceof File) || file.size > 5 * 1024 * 1024) {
    return { error: "Choose a PDF smaller than 5 MB." };
  }
  await checkAndRecordUsage(userId, "pdf_parse");
  try {
    const { getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    try {
      if (pdf.numPages > 40) return { error: "Choose a resume of 40 pages or fewer." };
      const pages: string[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        pages.push(
          content.items.flatMap((item) => ("str" in item ? [item.str + (item.hasEOL ? "\n" : " ")] : [])).join("").trim()
        );
        if (pages.join("\f").length > 50000) return { error: "Use a resume under 50,000 characters." };
      }
      if (!pages.some(Boolean)) {
        return { error: "This PDF has no selectable text. Run OCR or upload the original Word document." };
      }
      return { text: pages.join("\f") };
    } finally {
      await pdf.cleanup();
    }
  } catch {
    return { error: "This PDF could not be read. Unlock it or upload the original Word document." };
  }
}

const draftInput = z.object({
  title: z.string().max(160),
  body: z.string().max(50000),
  template: z.enum(templates),
  revision: z.number().int().nonnegative(),
});

export async function writeDraft(input: z.infer<typeof draftInput>) {
  const userId = await requireOwner();
  const parsed = draftInput.safeParse(input);
  if (!parsed.success) return null;
  const { revision, ...values } = parsed.data;
  const result =
    revision === 0
      ? await db.resumeDraft.createMany({ data: [{ userId, ...values }], skipDuplicates: true })
      : await db.resumeDraft.updateMany({
          where: { userId, revision },
          data: { ...values, revision: { increment: 1 } },
        });
  return result.count ? revision + 1 : null;
}

export async function saveOriginalWordCopy(name: string, base64Bytes: string): Promise<{ ok: boolean; error?: string }> {
  const userId = await requireOwner();
  const safeName = z.string().trim().min(1).max(160).safeParse(name);
  if (!safeName.success) return { ok: false, error: "Invalid filename." };

  const bytes = Buffer.from(base64Bytes, "base64");
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) {
    return { ok: false, error: "Word file must be between 1 byte and 5 MB." };
  }

  const latest = await db.resume.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!latest) {
    await db.resume.create({
      data: {
        userId,
        title: safeName.data.replace(/\.docx$/i, "").slice(0, 160) || "Original Word design",
        body: "Imported original Word document.",
        originalDocx: bytes,
        originalName: safeName.data,
      },
    });
  } else {
    await db.resume.update({
      where: { id: latest.id },
      data: { originalDocx: bytes, originalName: safeName.data },
    });
  }
  return { ok: true };
}
