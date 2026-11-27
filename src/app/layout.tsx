import type { Metadata, Viewport } from "next";
import { APP_NAME, BANK_NAME } from "@/config/app";
import "./globals.css";

export const metadata: Metadata = {
  title: BANK_NAME,
  description: `${BANK_NAME} with ${APP_NAME}, a banking companion that listens, sees and protects.`,
};

// Zoom stays enabled on purpose: low-vision users need it.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
