import {Landing} from "@/components/site/landing";
import {destination} from "@/lib/destinations";
import { googleEnabled, authOptions } from "@/lib/auth";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account-form";
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?:string }> }) {
  const next=(await searchParams).next;
  if (await getServerSession(authOptions)) redirect(destination(next));
  return <><Landing/><AccountForm next={next} origin={process.env.NEXTAUTH_URL} google={googleEnabled} error={Boolean((await searchParams).error)} /></>;
}
