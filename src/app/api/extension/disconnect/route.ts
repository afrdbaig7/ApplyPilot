import { hashToken } from "@/lib/accounts";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return Response.json({ ok: true, revoked: false });
  }
  const raw = authHeader.slice(7).trim();
  if (!raw) return Response.json({ ok: true, revoked: false });

  const tokenHash = hashToken(raw);
  const res = await db.extensionToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  return Response.json({ ok: true, revoked: res.count > 0 });
}
