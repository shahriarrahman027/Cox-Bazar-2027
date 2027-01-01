import { BudgetOverview } from "@/components/homepage/BudgetOverview";
import { FamilyHighlights } from "@/components/homepage/FamilyHighlights";
import { FeaturedDestinations } from "@/components/homepage/FeaturedDestinations";
import { GalleryPreview } from "@/components/homepage/GalleryPreview";
import { HeroSection } from "@/components/homepage/HeroSection";
import { ItineraryPreview } from "@/components/homepage/ItineraryPreview";
import { TripOverview } from "@/components/homepage/TripOverview";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/navigation/Navbar";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <TripOverview />
        <FeaturedDestinations />
        <ItineraryPreview />
        <BudgetOverview />
        <GalleryPreview />
        <FamilyHighlights />
      </main>
      <Footer />
    </div>
  );
}
