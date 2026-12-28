import { CartProvider } from "@/context/CartContext";
import Header from "@/components/layout/Header/Header";
import Footer from "@/components/layout/Footer/Footer";
import { isNewYearSeason } from "@/lib/season";
import Snow from "@/components/NewYear/Snow/Snow";
import NewYearBanner from "@/components/NewYear/NewYearBanner/NewYearBanner";
import Garland from "@/components/NewYear/Garland/Garland";

// Раз на годину сторінки оновлюються, щоб новорічне оформлення не застрягло в кеші,
// навіть якщо /api/cron/season не спрацював
export const revalidate = 3600;

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isNewYear = isNewYearSeason();

  return (
    <CartProvider>
      <div data-theme={isNewYear ? "newyear" : undefined}>
        {isNewYear && <Garland />}
        <Header />
        {isNewYear && <NewYearBanner />}
        {isNewYear && <Snow />}
        <main>{children}</main>
        <Footer />
      </div>
    </CartProvider>
  );
}
