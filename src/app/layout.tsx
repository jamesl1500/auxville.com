import type { Metadata } from "next";
import {
  Chango,
  Comic_Neue,
  Hanken_Grotesk,
  Pacifico,
  Permanent_Marker,
  Righteous,
  Special_Elite,
} from "next/font/google";
import { Suspense } from "react";
import { Header } from "@/components/header";
import { PlayerProvider } from "@/components/player";
import "./globals.css";

const body = Hanken_Grotesk({ variable: "--font-body", subsets: ["latin"] });
const bubble = Chango({ variable: "--font-bubble-face", subsets: ["latin"], weight: "400" });

// Fonts neighbors can paint a crib with. They load only on cribs that use them.
const marker = Permanent_Marker({
  variable: "--font-marker",
  subsets: ["latin"],
  weight: "400",
  preload: false,
});
const typewriter = Special_Elite({
  variable: "--font-typewriter",
  subsets: ["latin"],
  weight: "400",
  preload: false,
});
const comic = Comic_Neue({
  variable: "--font-comic",
  subsets: ["latin"],
  weight: ["400", "700"],
  preload: false,
});
const script = Pacifico({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
  preload: false,
});
const neon = Righteous({
  variable: "--font-neon",
  subsets: ["latin"],
  weight: "400",
  preload: false,
});
const fonts = [body, bubble, marker, typewriter, comic, script, neon]
  .map((font) => font.variable)
  .join(" ");

export const metadata: Metadata = {
  title: { default: "Auxville: Everybody gets the aux", template: "%s | Auxville" },
  description:
    "Build your crib, paint it your way, and share your music, photos and words with your neighbors.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fonts} antialiased`}>
      <body className="flex min-h-dvh flex-col font-sans">
        <a
          href="#main"
          className="btn absolute left-2 top-2 z-50 -translate-y-20 focus:translate-y-0"
        >
          Skip to content
        </a>
        <PlayerProvider>
          <Suspense fallback={<div className="h-16 bg-royal" />}>
            <Header />
          </Suspense>
          <main id="main" className="flex flex-1 flex-col">
            {children}
          </main>
        </PlayerProvider>
      </body>
    </html>
  );
}
