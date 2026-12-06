import type { Metadata } from "next";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-inter",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Clear402 | Verified x402 API Gateway & Local FX Rail on Celo",
  description:
    "Drop-in Self Agent ID gating, Celo native x402 settlement, and Textile FX local-currency payouts on Celo Mainnet (Chain ID 42220).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${ibmPlexMono.variable}`}>
      <body className="min-h-screen bg-[#1a1919] text-[#0c0a08] antialiased">
        {children}
      </body>
    </html>
  );
}
