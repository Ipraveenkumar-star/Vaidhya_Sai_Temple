import type { Metadata } from "next";
import "../shared";

export const metadata: Metadata = {
  title: { default: "Staff area", template: "%s | Staff area" },
  robots: { index: false, follow: false },
};

// The staff area is English-only for now. It is separate from the public site and its languages.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-cream">{children}</body>
    </html>
  );
}
