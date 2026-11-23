import Link from "next/link";
import Image from "next/image";
import { loadPublicData } from "@/lib/public-data";
import PublicNav from "@/components/public-nav";
import PublicFooter from "@/components/public-footer";

export const metadata = {
  title: "Donation Campaigns & Live Filling Meter | Sri Lanka Disaster Relief",
  description: "Support verified disaster relief campaigns in Sri Lanka with live filling progress meters tracking food rations, medical kits, and shelter aid.",
};

const DEFAULT_CAMPAIGNS = [
  {
    id: 1,
    name: "Southwest Monsoon Emergency Flood Relief",
    image: "/images/sl-flood-monitoring.jpg",
    goalAmount: 7500000,
    raisedAmount: 5850000,
    spentAmount: 3950000,
    category: "Flood Relief",
    badge: "Urgent Priority",
    description: "Deploying inflatable rescue boats, emergency drinking water filtration bowsers, and 5,000 dry ration packs to inundated lowlands in Colombo, Gampaha, and Kalutara districts.",
    supplies: [
      "Potable water bowsers & chlorine purification tablets",
      "Cooked meal packets & infant nutrition kits",
      "Life jackets & rubber rescue dinghies",
      "Sanitary & hygiene kits for relief shelters",
    ],
  },
  {
    id: 2,
    name: "Highland Landslide Search, Shelter & Rebuilding Fund",
    image: "/images/sl-landslide-rescue.jpg",
    goalAmount: 5000000,
    raisedAmount: 3920000,
    spentAmount: 2450000,
    category: "Landslide Recovery",
    badge: "Active Operations",
    description: "Support for evacuated families in Kegalle, Ratnapura, and Badulla districts. Providing temporary shelter bedding, heavy excavation support, and medical first-aid desks.",
    supplies: [
      "Temporary shelter bedding & tarpaulins",
      "Excavator fuel & tactical search gear",
      "Trauma counseling & child care support",
      "Resettlement land survey & essential rebuilding kits",
    ],
  },
  {
    id: 3,
    name: "1990 Suwa Seriya Emergency Medical Ambulance Kit Fund",
    image: "/images/sl-1990-suwaseriya.jpg",
    goalAmount: 4000000,
    raisedAmount: 3680000,
    spentAmount: 2900000,
    category: "Medical Logistics",
    badge: "Healthcare Force",
    description: "Equipping 1990 pre-hospital ambulances and mobile rural clinics with cardiac defibrillators, oxygen cylinders, burn dressings, and IV fluids during disaster surges.",
    supplies: [
      "Portable oxygen concentrators & masks",
      "Emergency intravenous (IV) hydration packs",
      "Automated External Defibrillator (AED) parts",
      "Waterproof paramedic field backpacks",
    ],
  },
];

/** Hardcoded Red Cross campaign tile — always appended to the grid regardless of API data. */
const RED_CROSS_CAMPAIGN = {
  id: 9999,
  name: "Red Cross Society Relief Fund",
  image: "/images/redcross-society-image.jpg",
  goalAmount: 6000000,
  raisedAmount: 4250000,
  spentAmount: 3100000,
  category: "Humanitarian Aid",
  badge: "Red Cross Verified",
  description:
    "Providing multi-disaster relief across all 25 districts, the Sri Lanka Red Cross Society supports affected communities with first aid, family reunification, and psychosocial care.",
  supplies: [
    "First aid kits & community health volunteer training",
    "Emergency blood bank collection & cold-chain transport",
    "Restoring Family Links (RFL) tracing services",
    "Psychosocial support & community resilience programs",
  ],
};

export default async function CampaignsPage() {
  const data = await loadPublicData();
  const { campaigns: apiCampaigns } = data;

  const baseCampaigns = (apiCampaigns.length > 0 ? apiCampaigns : DEFAULT_CAMPAIGNS).map((c, idx) => {
    const fallback = DEFAULT_CAMPAIGNS[idx % DEFAULT_CAMPAIGNS.length];
    return {
      ...fallback,
      ...c,
      image: (c as { image?: string }).image || fallback.image,
      category: (c as { category?: string }).category || fallback.category,
      badge: (c as { badge?: string }).badge || fallback.badge,
      description: (c as { description?: string }).description || fallback.description,
      supplies: (c as { supplies?: string[] }).supplies || fallback.supplies,
    };
  });

  /* Append the Red Cross tile so it always appears as the last card */
  const displayCampaigns = [...baseCampaigns, RED_CROSS_CAMPAIGN];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 selection:bg-rose-500 selection:text-white">
      <PublicNav activePage="campaigns" />

      {/* Hero Header from user's pricing hero - Light Theme */}
      <section className="bg-[#f8f9fa] text-slate-900 py-14 px-4 sm:px-6 border-b border-slate-200">
        <div className="mx-auto max-w-7xl text-center">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl text-slate-900">
            Active Disaster Relief Campaigns with <br />
            <span style={{ color: "#005288" }}>Live Donation Filling Meters</span>
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            Track each campaign&apos;s progress in real time as donations come in. 100% of every contribution goes directly to field supplies.
          </p>
        </div>
      </section>

      {/* Campaign Cards Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-3">
          {displayCampaigns.map((camp) => {
            const pct = Math.min(100, Math.round((camp.raisedAmount / camp.goalAmount) * 100));
            const remaining = Math.max(0, camp.goalAmount - camp.raisedAmount);

            return (
              <div
                key={camp.id}
                className="card-surface overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-md flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
              >
                <div>
                  {/* Campaign Image */}
                  <div className="relative h-52 w-full bg-slate-100 overflow-hidden">
                    <Image
                      src={camp.image}
                      alt={camp.name}
                      fill
                      className="object-cover"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-slate-800 border border-slate-200 shadow-xs">
                        {camp.category}
                      </span>
                    </div>
                    <div className="absolute bottom-3 right-3">
                      <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white shadow">
                        {pct}% Funded
                      </span>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-slate-900 leading-snug">
                      {camp.name}
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {camp.description}
                    </p>

                    {/* LIVE FILLING METER (PROGRESS BAR) */}
                    <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200/90">
                      <div className="flex items-center justify-between text-xs font-bold mb-2">
                        <span className="text-emerald-700">Campaign Filling Meter:</span>
                        <span className="text-slate-900 tabular-nums text-sm">{pct}% Complete</span>
                      </div>

                      {/* Visual Animated Filling Meter Bar */}
                      <div className="h-5 w-full overflow-hidden rounded-full bg-slate-200 p-1 shadow-inner">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-500 transition-all duration-500 shadow-sm"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600">
                        <span>
                          Raised: <strong className="text-slate-900 font-bold">LKR {camp.raisedAmount.toLocaleString()}</strong>
                        </span>
                        <span>
                          Goal: <strong className="text-slate-900 font-bold">LKR {camp.goalAmount.toLocaleString()}</strong>
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs text-slate-500 text-right">
                        Remaining Needed: <span className="text-rose-600 font-bold">LKR {remaining.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Supplies Checklist */}
                    <div className="mt-6">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                        Direct Relief Supplies Provided:
                      </h4>
                      <ul className="space-y-2 text-xs text-slate-600">
                        {camp.supplies.map((s, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-emerald-600 font-bold">✓</span>
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Card Action */}
                <div className="p-6 pt-0">
                  <Link
                    href="/donor"
                    className="block text-center rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-md transition"
                  >
                    Donate to this Campaign →
                  </Link>
                  <p className="mt-2 text-[11px] text-center text-slate-400">
                    Audited with Full Geo-Tagged Distribution Proof
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Impact Transparency Calculator from user's pricing template */}
        <div className="mt-16 rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                Audited & Verified
              </span>
              <h3 className="mt-3 text-2xl font-bold text-slate-900">
                Where Does Your Donation Go?
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                We believe in radical transparency. Every donation is linked to procurement receipts and verified by local Divisional Secretariats.
              </p>
              <div className="mt-6 space-y-4 text-xs sm:text-sm text-slate-700">
                <div className="flex items-start gap-3.5">
                  <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200/90 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-amber-700" aria-hidden="true">
                      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                      <path d="m3.3 7 8.7 5 8.7-5" />
                      <path d="M12 22V12" />
                    </svg>
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-900 text-sm">Dry Rations & Nutrition</h5>
                    <p className="text-slate-600 text-xs sm:text-sm mt-0.5 leading-relaxed">Rice, dhal, milk powder, canned fish, and bottled potable water for displaced families.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200/90 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-rose-600" aria-hidden="true">
                      <rect width="20" height="16" x="2" y="6" rx="3" />
                      <path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
                      <path d="M12 10v6" />
                      <path d="M9 13h6" />
                    </svg>
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-900 text-sm">Emergency Medical Consumables</h5>
                    <p className="text-slate-600 text-xs sm:text-sm mt-0.5 leading-relaxed">Bandages, sterile saline, IV fluids, and pediatric medication for 1990 ambulance field teams.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-200/90 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-blue-600" aria-hidden="true">
                      <path d="M19 21 12 4 5 21" />
                      <path d="M12 4v17" />
                      <path d="m2 21 3-7" />
                      <path d="m22 21-3-7" />
                    </svg>
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-900 text-sm">Shelter Care & Bedding</h5>
                    <p className="text-slate-600 text-xs sm:text-sm mt-0.5 leading-relaxed">Mattresses, clean blankets, emergency lamps, and sanitation supplies for community centres.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Calculator Card */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
              <h4 className="font-bold text-emerald-950 text-base">Community Impact Calculator</h4>
              <div className="mt-4 space-y-3 text-xs sm:text-sm">
                <div className="flex justify-between py-1.5 border-b border-emerald-200">
                  <span className="text-slate-600">LKR 2,500:</span>
                  <span className="font-bold text-slate-900">Feeds 1 Flood-Affected Family for 1 Week</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-emerald-200">
                  <span className="text-slate-600">LKR 5,000:</span>
                  <span className="font-bold text-slate-900">Clean Drinking Water for 50 Shelter Children</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-emerald-200">
                  <span className="text-slate-600">LKR 10,000:</span>
                  <span className="font-bold text-slate-900">1990 Suwa Seriya Emergency Trauma Kit</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-emerald-200">
                  <span className="text-slate-600">LKR 25,000:</span>
                  <span className="font-bold text-slate-900">Temporary Resettlement Family Kit</span>
                </div>
              </div>
              <div className="mt-5 pt-3 border-t-2 border-emerald-300 flex items-center justify-between font-bold text-emerald-900">
                <span>Administrative Overhead:</span>
                <span className="text-base text-emerald-700">0% (Fully Subsidized)</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
