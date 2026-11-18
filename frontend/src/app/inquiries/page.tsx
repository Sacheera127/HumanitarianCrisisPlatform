"use client";

import Link from "next/link";
import PublicNav from "@/components/public-nav";
import PublicFooter from "@/components/public-footer";
import AssistanceInquiryForm from "@/components/assistance-inquiry-form";

export default function InquiriesPage() {

  return (
    <main
      className="min-h-screen bg-slate-50 text-slate-900 selection:bg-rose-500 selection:text-white"
      suppressHydrationWarning
    >
      {/* Shared Navigation Bar with Active "Inquiries" */}
      <PublicNav activePage="inquiries" />

      {/* ========================================================
          HERO SECTION (Matches the Site Styling 100%)
          ======================================================== */}
      <section className="relative overflow-hidden bg-[#f8f9fa] text-slate-900 pt-6 sm:pt-8 pb-12 sm:pb-16 border-b border-slate-200/80">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-start gap-8 lg:gap-12 lg:grid-cols-2">

            {/* Left Side: Hero Info & Direct Hotline Dispatch */}
            <div className="pt-1 lg:pt-2">
              {/* Trust Badge with template orange accent */}
              <div
                className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold"
                style={{ background: "rgba(0, 82, 136, 0.12)", color: "#005288" }}
              >
                <span>🆘</span>
                <span className="uppercase tracking-wider">CITIZEN EMERGENCY DISPATCH & INQUIRY</span>
                <span className="opacity-40">|</span>
                <span>24/7 Islandwide</span>
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-slate-900 leading-[1.15]">
                Send Emergency Inquiry <br />
                <span style={{ color: "#005288" }}>For Rescue & Relief</span>
              </h1>

              <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-600 max-w-xl">
                Are you, your family, or your community trapped by rising floodwaters, in danger of hillside landslides, or in urgent need of clean drinking water, hot meals, or medical care? Submit your urgent assistance inquiry directly on this page for rapid dispatch with <strong>119 Police</strong> and <strong>1990 Suwa Seriya</strong>.
              </p>

              {/* Direct Hotlines Callout Buttons */}
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="tel:1990"
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-3.5 text-sm font-bold text-white shadow-xs transition inline-flex items-center gap-2"
                >
                  <span>🚑</span>
                  <span>Call 1990 Ambulance</span>
                </a>
                <a
                  href="tel:119"
                  className="rounded-xl bg-rose-600 hover:bg-rose-500 px-5 py-3.5 text-sm font-bold text-white shadow-xs transition inline-flex items-center gap-2"
                >
                  <span>🚨</span>
                  <span>Call 119 Police</span>
                </a>
                <a
                  href="tel:117"
                  className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-5 py-3.5 text-sm font-bold text-slate-700 shadow-xs transition inline-flex items-center gap-2"
                >
                  <span>📞</span>
                  <span>Call 117 DMC</span>
                </a>
              </div>

              {/* Micro-trust indicators */}
              <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-600 font-medium">
                <div className="flex items-center gap-1 text-amber-500">
                  <span>★★★★★</span>
                  <span className="text-slate-800 font-bold">100% Free Public Citizen Service</span>
                </div>
                <span className="text-slate-300">|</span>
                <div className="flex items-center gap-1 text-emerald-600 font-semibold">
                  <span>✓</span>
                  <span>Direct Hotline 119 & 1990 Dispatch</span>
                </div>
              </div>
            </div>

            {/* Right Side: Direct Submit Assistance Inquiry Form on the Visiting Page */}
            <div>
              <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-xl">
                <AssistanceInquiryForm />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          HOW IT WORKS (Clean White Cards Matching First Page)
          ======================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center max-w-3xl mx-auto">
          <span
            className="rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
            style={{ background: "rgba(0, 82, 136, 0.12)", color: "#005288" }}
          >
            Dispatch Protocol
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            What Happens After You Submit an Inquiry?
          </h2>
          <p className="mt-2 text-base text-slate-600">
            Every submitted inquiry undergoes swift priority triage followed by immediate deployment to Sri Lanka Police 119 and 1990 Suwa Seriya ambulance depots.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          <div className="card-surface p-6 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:shadow-md transition">
            <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 font-black grid place-items-center text-base border border-rose-200">
              1
            </div>
            <h4 className="mt-4 font-bold text-slate-900 text-base">Immediate Triage</h4>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Urgency scoring ranks requests based on flood levels, vulnerable persons (infants, elderly), and medical conditions.
            </p>
          </div>

          <div className="card-surface p-6 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:shadow-md transition">
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 font-black grid place-items-center text-base border border-amber-200">
              2
            </div>
            <h4 className="mt-4 font-bold text-slate-900 text-base">Officer Verification</h4>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              District coordinators and Grama Niladharis verify local conditions and assign nearest response units.
            </p>
          </div>

          <div className="card-surface p-6 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:shadow-md transition">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 font-black grid place-items-center text-base border border-emerald-200">
              3
            </div>
            <h4 className="mt-4 font-bold text-slate-900 text-base">Dispatch & Fulfillment</h4>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Rescue boats, 1990 ambulances, or relief dry ration supplies are dispatched with real-time tracking in your portal.
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================
          BOTTOM CTA BANNER (Identical to First Page)
          ======================================================== */}
      <section
        className="py-14 text-white px-4 sm:px-6"
        style={{ background: "linear-gradient(145deg, #00223b 0%, #005288 60%, #006da6 100%)" }}
      >
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-extrabold sm:text-4xl text-white">
            Immediate Life Danger in Sri Lanka?
          </h2>
          <p className="mt-3 text-base text-blue-100 font-medium">
            Dial toll-free 24/7 emergency hotlines directly from any mobile or landline:
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href="tel:1990"
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-3.5 text-sm font-bold text-white shadow-md transition"
            >
              🚑 Call 1990 Suwa Seriya
            </a>
            <a
              href="tel:119"
              className="rounded-xl bg-rose-700 hover:bg-rose-800 px-6 py-3.5 text-sm font-bold text-white shadow-md transition"
            >
              🚨 Call 119 Police
            </a>
            <a
              href="tel:117"
              className="rounded-xl bg-slate-900 hover:bg-slate-800 px-6 py-3.5 text-sm font-bold text-white shadow-md transition"
            >
              📞 Call 117 DMC
            </a>
          </div>
        </div>
      </section>

      {/* Shared Footer */}
      <PublicFooter />
    </main>
  );
}
