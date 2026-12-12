import type { Metadata } from "next";
import "../shared";

export const metadata: Metadata = {
  title: "Language · மொழி · भाषा",
  robots: { index: false },
};

export default function ChooserLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
