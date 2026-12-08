import type { Metadata, Viewport } from "next";
import "./globals.css";
import BottomNav from "@/components/shared/BottomNav"; // 🟢 TAMBAHAN BARU

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false, 
  themeColor: "#020617",
};

export const metadata: Metadata = {
  title: "Go Shredded",
  description: "AI Hypertrophy Auto-Regulation",
  applicationName: "Go Shredded",
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Go Shredded", statusBarStyle: "black-translucent" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="antialiased bg-black text-white">
        {children}
        <BottomNav /> {/* 🟢 TAMBAHAN BARU */}
      </body>
    </html>
  );
}