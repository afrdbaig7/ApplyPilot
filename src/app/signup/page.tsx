import {Landing} from "@/components/site/landing";
import {destination} from "@/lib/destinations";
import { googleEnabled, authOptions } from "@/lib/auth";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account-form";
export default async function Signup({searchParams}:{searchParams:Promise<{next?:string; ref?:string}>}) {
  const sp=await searchParams;
  const next=sp.next;
  if (await getServerSession(authOptions)) redirect(destination(next));
  return <><Landing/><AccountForm signup next={next} refCode={sp.ref} origin={process.env.NEXTAUTH_URL} google={googleEnabled} /></>;
}
