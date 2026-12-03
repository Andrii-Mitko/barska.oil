import styles from "./page.module.css";
import HeroSection from "@/components/sections/HeroSection/HeroSection";
import AboutSection from "@/components/sections/AboutSection/AboutSection";
import ProductsSection from "@/components/sections/ProductsSection/ProductsSection";
import TrustBar from "@/components/sections/TrustBar/TrustBar";
import ProductShowcase from "@/components/sections/ProductShowcase/ProductShowcase";
import FarmSupply from "@/components/sections/FarmSupply/FarmSupply";
import NewYearGreeting from "@/components/NewYear/NewYearGreeting/NewYearGreeting";
import { isNewYear } from "@/lib/season";
import NewYearPoster from "@/components/NewYear/NewYearPoster/NewYearPoster";

export default function Home() {
  return (
    <div className={styles.page}>
      <HeroSection />
      {isNewYear && <NewYearPoster />}
      {isNewYear && <NewYearGreeting />}
      <TrustBar />
      <ProductShowcase />
      <AboutSection />
      <FarmSupply />
      <ProductsSection />
    </div>
  );
}
