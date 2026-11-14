import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import AiDisasterAssistant from "@/components/ai-disaster-assistant";
import AutoLocationTracker from "@/components/auto-location-tracker";

export const metadata: Metadata = {
  title: "Sri Lanka Disaster Management & Emergency Response System | 119 · 1990",
  description: "Official emergency coordination, early disaster alerts, shelter locator, and citizen assistance inquiry portal for Sri Lanka. Emergency Hotlines: Police 119, Suwa Seriya Ambulance 1990.",
  icons: {
    icon: "/images/sl-dms-logo.jpg",
    shortcut: "/images/sl-dms-logo.jpg",
    apple: "/images/sl-dms-logo.jpg",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/images/sl-dms-logo.jpg" />
        <link rel="apple-touch-icon" href="/images/sl-dms-logo.jpg" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossOrigin="" />
        <script src="https://accounts.google.com/gsi/client" async defer></script>
      </head>
      <body className="bg-slate-50 text-slate-900 antialiased" suppressHydrationWarning>
        {children}
        <AiDisasterAssistant />
        <AutoLocationTracker />
      </body>
    </html>
  );
}
