import { FamilyHighlights } from "@/components/homepage/FamilyHighlights";
import { HeroSection } from "@/components/homepage/HeroSection";
import { HomeDirectory } from "@/components/homepage/HomeDirectory";
import { TripOverview } from "@/components/homepage/TripOverview";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <TripOverview />
      <HomeDirectory />
      <FamilyHighlights />
    </>
  );
}
