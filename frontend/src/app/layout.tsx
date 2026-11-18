import type { Metadata } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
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
        <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
        {/* Strip browser-extension injected attributes like bis_skin_checked to prevent hydration mismatches */}
        <Script
          id="strip-ext-attrs"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var clean = function(el) {
                    if (el && el.removeAttribute) {
                      el.removeAttribute('bis_skin_checked');
                    }
                  };
                  new MutationObserver(function(mutations) {
                    for (var i = 0; i < mutations.length; i++) {
                      var m = mutations[i];
                      if (m.type === 'attributes' && m.attributeName === 'bis_skin_checked') {
                        clean(m.target);
                      } else if (m.type === 'childList') {
                        for (var j = 0; j < m.addedNodes.length; j++) {
                          var node = m.addedNodes[j];
                          if (node.nodeType === 1) {
                            clean(node);
                            if (node.querySelectorAll) {
                              var inner = node.querySelectorAll('[bis_skin_checked]');
                              for (var k = 0; k < inner.length; k++) clean(inner[k]);
                            }
                          }
                        }
                      }
                    }
                  }).observe(document.documentElement, {
                    attributes: true,
                    childList: true,
                    subtree: true,
                    attributeFilter: ['bis_skin_checked']
                  });
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="bg-slate-50 text-slate-900 antialiased" suppressHydrationWarning>
        {children}
        <AiDisasterAssistant />
        <AutoLocationTracker />
      </body>
    </html>
  );
}
