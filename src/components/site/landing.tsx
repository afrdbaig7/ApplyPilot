import {Navbar} from "@/components/site/navbar";
import {Hero} from "@/components/site/hero";
import {HowItWorks} from "@/components/site/how-it-works";
import {FeaturesGrid} from "@/components/site/features-grid";
import {ExtrasIntro} from "@/components/site/extras-intro";
import {Faq} from "@/components/site/faq";
import {Footer} from "@/components/site/footer";
import {FloatingHelp} from "@/components/site/floating-help";
export function Landing({signedIn=false}:{signedIn?:boolean}){
 return <div className="flex min-h-screen flex-col"><Navbar signedIn={signedIn}/><main className="flex-1"><Hero/><HowItWorks/><FeaturesGrid/><ExtrasIntro/><Faq/></main><FloatingHelp/><Footer/></div>;
}
