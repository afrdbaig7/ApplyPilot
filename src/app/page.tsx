import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {Landing} from "@/components/site/landing";

export default async function Home(){
  return <Landing signedIn={Boolean(await getServerSession(authOptions))}/>;
}
