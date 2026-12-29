import type { Metadata } from "next";
import HeroSection from "@/components/sections/HeroSection/HeroSection";
import AboutSection from "@/components/sections/AboutSection/AboutSection";
import ProductsSection from "@/components/sections/ProductsSection/ProductsSection";
import ReviewsSection from "@/components/reviews/ReviewsSection/ReviewsSection";
import TrustBar from "@/components/sections/TrustBar/TrustBar";
import ProductShowcase from "@/components/sections/ProductShowcase/ProductShowcase";
import FarmSupply from "@/components/sections/FarmSupply/FarmSupply";
import NewYearGreeting from "@/components/NewYear/NewYearGreeting/NewYearGreeting";
import { isNewYearSeason } from "@/lib/season";
import NewYearPoster from "@/components/NewYear/NewYearPoster/NewYearPoster";
import styles from "./page.module.css";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default function Home() {
  const isNewYear = isNewYearSeason();

  return (
    <div className={styles.page}>
      <HeroSection />
      {isNewYear && <NewYearPoster />}
      {isNewYear && <NewYearGreeting />}
      <TrustBar />
      <ProductShowcase />
      <div className="container">
        <ReviewsSection />
      </div>
      <AboutSection />
      <FarmSupply />
      <ProductsSection />
    </div>
  );
}
