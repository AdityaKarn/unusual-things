import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Newsreader } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Motion } from "@/components/Motion";
import { isLocalMode, siteUrl } from "@/lib/config";
import "./globals.css";

const newsreader = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-newsreader", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex", display: "swap" });

const description = "An ongoing index of peculiar habits, private rituals and oddly specific behaviours shared by ordinary people.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "The Index of Unusual Habits", template: "%s | The Index of Unusual Habits" },
  description,
  openGraph: { type: "website", siteName: "The Index of Unusual Habits", locale: "en_GB", title: "The Index of Unusual Habits", description },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#f3f0e8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${newsreader.variable} ${inter.variable} ${plex.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#content" className="button sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50">Skip to content</a>
        {isLocalMode && (
          <p className="bg-ink px-4 py-1.5 text-center font-mono text-meta text-paper">
            Local development archive. Entries added here stay on this machine and are not published.
          </p>
        )}
        <Motion>
          <Header />
          <main id="content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
          <Footer />
        </Motion>
      </body>
    </html>
  );
}
