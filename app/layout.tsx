import type { Metadata, Viewport } from "next";
import "./globals.css";
import BottomNav from "@/components/shared/BottomNav"; // 🟢 TAMBAHAN BARU

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false, 
  themeColor: "#000000",
};

export const metadata: Metadata = {
  title: "Go Shredded",
  description: "AI Hypertrophy Auto-Regulation",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased bg-black text-white">
        {children}
        <BottomNav /> {/* 🟢 TAMBAHAN BARU */}
      </body>
    </html>
  );
}