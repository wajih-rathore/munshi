import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Lexend } from "next/font/google";
import { APP_NAME, BANK_NAME } from "@/config/app";
import { SwRegister } from "./sw-register";
import "./globals.css";

// Atkinson Hyperlegible for words everywhere (docs/DESIGN.md §2.6); the mono is only for the console's data panel.
// (next/font warns it has no fallback metrics for the Atkinson families; harmless.)
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-atkinson" });
const atkinsonMono = Atkinson_Hyperlegible_Mono({ subsets: ["latin"], variable: "--font-atkinson-mono" });
// Money digits only (amounts, notes, counters): Lexend's plain zero. Words stay in Atkinson.
const lexend = Lexend({ subsets: ["latin"], variable: "--font-lexend" });

export const metadata: Metadata = {
  title: BANK_NAME,
  description: `${BANK_NAME} with ${APP_NAME}, a banking companion that listens, sees and protects.`,
};

// Zoom stays enabled on purpose: low-vision users need it. Routes override themeColor (Verbi = #08080A).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#F3F4F0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${atkinson.variable} ${atkinsonMono.variable} ${lexend.variable} antialiased`}>
      <body className="flex flex-col">
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
