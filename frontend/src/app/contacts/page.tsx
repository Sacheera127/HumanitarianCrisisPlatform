import React from "react";
import PublicNav from "@/components/public-nav";
import PublicFooter from "@/components/public-footer";
import ContactDirectory from "./contact-directory";

export const metadata = {
  title: "Emergency Contacts & Helplines | 119 · 1990 · 117 | Sri Lanka",
  description:
    "Official 24/7 national emergency hotlines for Sri Lanka: Sri Lanka Police 119, Suwa Seriya Ambulance 1990, DMC 117, Fire & Rescue 110, Red Cross 1989, and NBRO Landslide unit.",
};

export default function ContactsPage() {
  return (
    <main className="min-h-screen bg-[#f6f7fb] text-slate-900 font-sans antialiased selection:bg-rose-500 selection:text-white">
      <PublicNav activePage="contacts" />
      <ContactDirectory />
      <PublicFooter />
    </main>
  );
}
