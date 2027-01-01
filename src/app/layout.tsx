import type { Metadata } from "next";
import {
  Hind_Siliguri,
  JetBrains_Mono,
  Playfair_Display,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Providers } from "@/components/layout/Providers";
import { Navbar } from "@/components/navigation/Navbar";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "কক্সবাজার প্ল্যানার — ব্যক্তিগত কক্সবাজার ট্রিপ প্ল্যানার | Cox's Bazar Planner",
  description:
    "আপনার যাত্রার তারিখ, যাত্রী সংখ্যা, বাজেট, যাতায়াত ও হোটেল ক্যাটাগরি অনুযায়ী তৈরি করুন নিজস্ব কক্সবাজার ট্রিপ ওয়ার্কস্পেস।",
  keywords: [
    "Cox's Bazar Trip Planner",
    "কক্সবাজার ট্রিপ প্ল্যানার",
    "Personalized Travel Workspace",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      suppressHydrationWarning
      className={`${hindSiliguri.variable} ${plusJakartaSans.variable} ${playfairDisplay.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
