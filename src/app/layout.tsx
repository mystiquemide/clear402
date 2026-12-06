import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Clear402 | Verified x402 Gateway & Local-FX Settlement on Celo",
  description:
    "Block unverified bots with Self Agent ID, charge verified agents per request over Celo x402, and settle earnings into local stablecoins via Textile FX.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} dark`}>
      <body className="min-h-screen bg-[#0A0B0D] text-[#F4F5F7] antialiased">
        {children}
      </body>
    </html>
  );
}
