import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@excalidraw/excalidraw/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sketchbook — your local canvas studio",
  description: "A private local library for all your Excalidraw canvases.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
