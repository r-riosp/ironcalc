import type { Metadata, Viewport } from "next";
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
  title: "IronCalc — Calculadora de 1RM e Cronômetro de Descanso",
  description:
    "Aplicação mobile-first para calcular 1RM estimado pela fórmula de Epley, gerar tabela de cargas arredondadas para múltiplos de 2 kg, controlar descanso e salvar histórico local.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09090b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full dark antialiased`}
    >
      <body className="min-h-full bg-[#09090b] text-[#f4f4f5] selection:bg-amber-500 selection:text-zinc-950">
        {children}
      </body>
    </html>
  );
}
