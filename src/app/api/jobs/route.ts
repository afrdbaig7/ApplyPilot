import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { loadJobs } from "@/lib/jobs";
export async function GET() {
 if (!await getServerSession(authOptions)) return Response.json({error:"Sign in to view openings."},{status:401});
 return Response.json(await loadJobs(),{headers:{"Cache-Control":"private, no-store"}});
}
