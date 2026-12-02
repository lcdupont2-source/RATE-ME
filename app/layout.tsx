import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { LanguageProvider } from "@/lib/i18n";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RateMe — Instinctive Photo Duels",
  description:
    "Des choix à l'instinct, un classement sincère. Comparez deux portraits en un geste, en toute confidentialité.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased bg-black`}
    >
      <body className="min-h-dvh flex flex-col bg-transparent text-slate-100">
        <div
          aria-hidden="true"
          className="aurora-backdrop pointer-events-none fixed inset-0 -z-10"
        />
        <LanguageProvider>
          <Navbar />
          <div className="flex-1 flex flex-col pb-16 sm:pb-0">{children}</div>
        </LanguageProvider>
      </body>
    </html>
  );
}
