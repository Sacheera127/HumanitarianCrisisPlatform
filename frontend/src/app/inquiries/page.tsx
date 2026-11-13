import Link from "next/link";
import PublicNav from "@/components/public-nav";
import PublicFooter from "@/components/public-footer";

export const metadata = {
  title: "Emergency Inquiries & Immediate Dispatch | Call 119 · 1990",
  description: "Submit urgent citizen inquiries for rescue, safe shelter, food rations, and medical aid in Sri Lanka. Call 119 Police and 1990 Suwa Seriya Ambulance.",
};

export default function InquiriesPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 selection:bg-rose-500 selection:text-white">
      <PublicNav activePage="inquiries" />

      {/* Hero / Booking Section from user's bookdemo.html */}
      <section
        className="py-16 border-b border-amber-200/60 relative overflow-hidden"
        style={{ backgroundColor: "#fef9ee" }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            {/* Left Side: Overlapping Profiles & Text */}
            <div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-amber-500/20 text-amber-900 px-3.5 py-1 text-xs font-bold uppercase tracking-wider border border-amber-300">
                  Citizen Emergency Dispatch
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  Responders On Standby 24/7
                </span>
              </div>

              {/* Overlapping Profiles from user's template */}
              <div className="mt-6 flex items-center">
                <div className="relative flex -space-x-3 overflow-hidden">
                  <div className="inline-block h-16 w-16 rounded-full ring-4 ring-amber-100 bg-rose-600 text-white font-bold grid place-items-center text-sm shadow">
                    119
                  </div>
                  <div className="inline-block h-16 w-16 rounded-full ring-4 ring-amber-100 bg-emerald-600 text-white font-bold grid place-items-center text-sm shadow">
                    1990
                  </div>
                  <div className="inline-block h-16 w-16 rounded-full ring-4 ring-amber-100 bg-blue-700 text-white font-bold grid place-items-center text-sm shadow">
                    DMC
                  </div>
                  <div className="inline-block h-16 w-16 rounded-full ring-4 ring-amber-100 bg-amber-600 text-white font-bold grid place-items-center text-sm shadow">
                    EOC
                  </div>
                </div>

                <div className="ms-6">
                  <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
                    Send an Inquiry to <br />
                    <span className="text-rose-600">Dispatch Rescue & Aid</span>
                  </h1>
                </div>
              </div>

              <p className="mt-4 text-base text-slate-700 leading-relaxed max-w-lg">
                Are you, your family, or your village trapped by rising floodwaters, threatened by hillside earth-slips, or in urgent need of clean drinking water, hot meals, or medical care? Submit your inquiry here or call the toll-free emergency numbers immediately.
              </p>

              {/* Direct Hotlines Callout */}
              <div className="mt-6 grid grid-cols-2 gap-3 max-w-lg">
                <a
                  href="tel:1990"
                  className="rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-4 transition hover:bg-emerald-100 shadow-sm"
                >
                  <div className="text-2xl">🚑</div>
                  <div className="text-xs font-bold text-emerald-800 uppercase mt-1">Medical Ambulance</div>
                  <div className="text-xl font-black text-emerald-950">Call 1990</div>
                  <div className="text-[11px] text-emerald-700 mt-0.5">Free Suwa Seriya EMTs</div>
                </a>

                <a
                  href="tel:119"
                  className="rounded-2xl border-2 border-rose-500 bg-rose-50 p-4 transition hover:bg-rose-100 shadow-sm"
                >
                  <div className="text-2xl">🚨</div>
                  <div className="text-xs font-bold text-rose-800 uppercase mt-1">Police Emergency</div>
                  <div className="text-xl font-black text-rose-950">Call 119</div>
                  <div className="text-[11px] text-rose-700 mt-0.5">Rescue & Disaster Squads</div>
                </a>
              </div>
            </div>

            {/* Right Side: Form Card from user's template */}
            <div>
              <div className="rounded-3xl border border-amber-200/80 bg-white p-6 sm:p-8 shadow-xl">
                <span className="rounded-full bg-rose-100 px-3 py-1 text-[11px] font-bold text-rose-800">
                  Citizen Assistance Request
                </span>
                <h3 className="mt-2 text-2xl font-bold text-slate-900">
                  Submit Inquiry in 2 Minutes
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Tell us your location and urgent need. Our divisional coordinators will evaluate the situation and mobilize nearest responders.
                </p>

                <div className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Select Assistance Needed:
                    </label>
                    <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
                      <span className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                        🌊 Flood Evacuation
                      </span>
                      <span className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                        ⛰️ Landslide Danger
                      </span>
                      <span className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                        🍞 Food & Water Packs
                      </span>
                      <span className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                        🏥 Medical Assistance
                      </span>
                    </div>
                  </div>

                  <Link
                    href="/portal/new"
                    className="block text-center rounded-xl bg-gradient-to-r from-rose-600 via-rose-500 to-red-600 px-5 py-3.5 text-sm font-bold text-white shadow-md hover:from-rose-500 hover:to-red-500 transition"
                  >
                    Open Official Request Form →
                  </Link>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <Link href="/portal" className="text-blue-600 font-semibold hover:underline">
                      📋 Track Existing Inquiry Status
                    </Link>
                    <span>100% Free · No Payment Required</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Banner with Chat/Call Icon from user's template */}
        <div className="mt-12 bg-rose-600 text-white py-3 px-6 shadow-inner flex items-center justify-between flex-wrap gap-3">
          <div className="text-xs sm:text-sm font-bold flex items-center gap-2">
            <span>📞</span>
            <span>Immediate Life Danger in Sri Lanka? Dial 119 for Police or 1990 for Ambulance.</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <a href="tel:119" className="rounded-lg bg-white text-rose-700 px-3 py-1 font-extrabold hover:bg-slate-100">
              Dial 119
            </a>
            <a href="tel:1990" className="rounded-lg bg-emerald-700 text-white px-3 py-1 font-extrabold hover:bg-emerald-600">
              Dial 1990
            </a>
          </div>
        </div>
      </section>

      {/* Inquiry Process & FAQ Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center max-w-3xl mx-auto">
          <span className="rounded-full bg-slate-200 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-800">
            How It Works
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            What Happens After You Submit an Inquiry?
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Every submitted inquiry undergoes swift automated classification followed by human verification by authorized coordinators.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          <div className="card-surface p-6 rounded-2xl border border-slate-200 bg-white">
            <div className="h-10 w-10 rounded-xl bg-rose-100 text-rose-600 font-black grid place-items-center text-base">
              1
            </div>
            <h4 className="mt-4 font-bold text-slate-900 text-base">Immediate Triage</h4>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Urgency scoring ranks requests based on flood levels, vulnerable persons (infants, elderly), and medical conditions.
            </p>
          </div>

          <div className="card-surface p-6 rounded-2xl border border-slate-200 bg-white">
            <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 font-black grid place-items-center text-base">
              2
            </div>
            <h4 className="mt-4 font-bold text-slate-900 text-base">Officer Verification</h4>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              District coordinators and Grama Niladharis verify local conditions and assign nearest response units.
            </p>
          </div>

          <div className="card-surface p-6 rounded-2xl border border-slate-200 bg-white">
            <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 font-black grid place-items-center text-base">
              3
            </div>
            <h4 className="mt-4 font-bold text-slate-900 text-base">Dispatch & Fulfillment</h4>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Rescue boats, 1990 ambulances, or relief dry ration supplies are dispatched with real-time tracking in your portal.
            </p>
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
