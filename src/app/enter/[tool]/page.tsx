import {getServerSession} from "next-auth";
import {redirect} from "next/navigation";
import {authOptions} from "@/lib/auth";
import {destination} from "@/lib/destinations";
export default async function Enter({params}:{params:Promise<{tool:string}>}){
 const {tool}=await params;
 redirect(await getServerSession(authOptions)?destination(tool):"/login?next="+encodeURIComponent(tool));
}
