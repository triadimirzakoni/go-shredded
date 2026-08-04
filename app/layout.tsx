import type { Metadata, Viewport } from "next";
import "./globals.css";

// Mencegah zoom in di Safari/Chrome Mobile saat tap cepat
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false, 
  themeColor: "#000000",
};

export const metadata: Metadata = {
  title: "Go Shredded App",
  description: "Frictionless Hypertrophy Auto-Regulation",
  manifest: "/manifest.json", // Disiapkan untuk PWA
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-black text-white">
        {children}
      </body>
    </html>
  );
}