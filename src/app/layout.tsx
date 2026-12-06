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
    "Drop-in Self Agent ID verification, Celo native x402 per-request settlement, and Textile FX local-currency payouts on Celo Mainnet (Chain ID 42220).",
  openGraph: {
    title: "Clear402 | Verified x402 API Gateway & Local FX Rail on Celo",
    description:
      "Verify AI agents with Self Agent ID, settle x402 calls on Celo Mainnet, and sweep USDt revenue into cNGN, wBRL, and wARS via Textile FX.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Clear402 | Verified x402 API Gateway on Celo Mainnet",
    description:
      "Self Agent ID gating + Celo native x402 settlement + Textile FX local currency payouts.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${ibmPlexMono.variable}`}>
      <body className="min-h-screen bg-white text-[#0c0a08] antialiased">
        {children}
      </body>
    </html>
  );
}
