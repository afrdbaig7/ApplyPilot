import { db } from "@/lib/db";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token")?.trim();
  if (!token) {
    return new Response("Missing unsubscribe token.", { status: 400 });
  }

  const deleted = await db.savedSearch.deleteMany({
    where: { unsubToken: token },
  });

  const message =
    deleted.count > 0
      ? "You have been unsubscribed from that ApplyPilot weekly job alert."
      : "That job alert link was already unsubscribed or invalid.";

  return new Response(
    `<!doctype html><html><body style="font-family:system-ui,sans-serif;max-width:520px;margin:48px auto;padding:0 16px;"><h1>Job alert updated</h1><p>${message}</p><p><a href="/jobs">Back to ApplyPilot Jobs</a></p></body></html>`,
    {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    },
  );
}
