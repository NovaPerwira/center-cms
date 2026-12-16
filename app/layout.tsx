import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Center CMS",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* Browser extensions (translators, etc.) add attributes to <body> before React loads; that is not a bug in the page. */}
      <body suppressHydrationWarning className="min-h-screen font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
