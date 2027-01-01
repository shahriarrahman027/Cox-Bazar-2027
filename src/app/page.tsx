import { DestinationShowcase } from "@/components/homepage/DestinationShowcase";
import { HeroSection } from "@/components/homepage/HeroSection";
import { PlatformOverview } from "@/components/homepage/PlatformOverview";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <PlatformOverview />
      <DestinationShowcase />
    </>
  );
}
