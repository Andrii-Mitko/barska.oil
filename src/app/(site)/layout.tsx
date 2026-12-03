import { CartProvider } from "@/context/CartContext";
import Header from "@/components/layout/Header/Header";
import Footer from "@/components/layout/Footer/Footer";
import { isNewYear } from "@/lib/season";
import Snow from "@/components/NewYear/Snow/Snow";
import NewYearBanner from "@/components/NewYear/NewYearBanner/NewYearBanner";
import Garland from "@/components/NewYear/Garland/Garland";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
