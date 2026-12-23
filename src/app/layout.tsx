import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@excalidraw/excalidraw/index.css";
import "./globals.css";
import AuthGate from "@/components/AuthGate";

export const metadata: Metadata = {
  title: "Sketchbook — team canvas studio",
  description: "Excalidraw canvases for the team.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased"><AuthGate>{children}</AuthGate></body>
    </html>
  );
}
