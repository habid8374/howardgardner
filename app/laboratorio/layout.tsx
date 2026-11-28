import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope, JetBrains_Mono } from "next/font/google";
import "../globals.css";
import { SITE_URL } from "@/lib/site";

/* Laboratorio: prototipos de diseño para revisar con el colegio antes de pasarlos al sitio.
   No aparece en el menú, no se indexa y no está en el mapa del sitio. */
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz", "SOFT"], display: "swap" });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-mono-hud", subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Howard Gardner Bilingual School · Sabanalarga",
  description: "Colegio bilingüe en Sabanalarga, Atlántico. Único colegio A+ de Sabanalarga según el ICFES 2026.",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
};

export const viewport: Viewport = { themeColor: "#2c5ea8", width: "device-width", initialScale: 1 };

export default function LabLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO" className={`${fraunces.variable} ${manrope.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
