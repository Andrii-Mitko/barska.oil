import type { Metadata } from "next";

// Кабінет — особисті сторінки, у пошук їх не віддаємо
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
