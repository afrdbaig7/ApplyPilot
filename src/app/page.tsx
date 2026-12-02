import { Navbar } from "@/components/site/navbar";
import { Hero } from "@/components/site/hero";
import { HowItWorks } from "@/components/site/how-it-works";
import { FeaturesGrid } from "@/components/site/features-grid";
import { AtsChecker } from "@/components/site/ats-checker";
import { TailorDemo } from "@/components/site/tailor-demo";
import { ExtrasIntro } from "@/components/site/extras-intro";
import { GhostDetector } from "@/components/site/ghost-detector";
import { InterviewCopilot } from "@/components/site/interview-copilot";
import { SalaryRadar } from "@/components/site/salary-radar";
import { AbLab } from "@/components/site/ab-lab";
import { StreakWidget } from "@/components/site/streak-widget";
import { ApplyWizard } from "@/components/site/apply-wizard";
import { Pricing } from "@/components/site/pricing";
import { Faq } from "@/components/site/faq";
import { FloatingHelp } from "@/components/site/floating-help";
import { Footer } from "@/components/site/footer";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <FeaturesGrid />
        <AtsChecker />
        <TailorDemo />
        <ExtrasIntro />
        <GhostDetector />
        <InterviewCopilot />
        <SalaryRadar />
        <AbLab />
        <StreakWidget />
        <ApplyWizard />
        <Pricing />
        <Faq />
      </main>
      <FloatingHelp />
      <Footer />
    </div>
  );
}
