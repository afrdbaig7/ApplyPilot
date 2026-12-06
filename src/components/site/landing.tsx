import { Navbar } from "@/components/site/navbar";
import { Hero } from "@/components/site/hero";
import { HowItWorks } from "@/components/site/how-it-works";
import { FeaturesGrid } from "@/components/site/features-grid";
import { AtsChecker } from "@/components/site/ats-checker";
import { TailorDemo } from "@/components/site/tailor-demo";
import { ExtrasIntro } from "@/components/site/extras-intro";
import { GhostDetector } from "@/components/site/ghost-detector";
import { SalaryRadar } from "@/components/site/salary-radar";
import { AbLab } from "@/components/site/ab-lab";
import { StreakWidget } from "@/components/site/streak-widget";
import { ApplyWizard } from "@/components/site/apply-wizard";
import { Pricing } from "@/components/site/pricing";
import { Faq } from "@/components/site/faq";
import { Footer } from "@/components/site/footer";
import { FloatingHelp } from "@/components/site/floating-help";
import { CookieNotice } from "@/components/cookie-notice";

export function Landing({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar signedIn={signedIn} />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <FeaturesGrid />
        <AtsChecker />
        <TailorDemo />
        <ExtrasIntro />
        <GhostDetector />
        <SalaryRadar />
        <AbLab />
        <StreakWidget />
        <ApplyWizard signedIn={signedIn} />
        <Pricing />
        <Faq />
      </main>
      <FloatingHelp />
      <CookieNotice />
      <Footer />
    </div>
  );
}
