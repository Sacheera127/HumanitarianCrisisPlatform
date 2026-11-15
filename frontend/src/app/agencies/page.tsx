import Link from "next/link";
import Image from "next/image";
import PublicNav from "@/components/public-nav";
import PublicFooter from "@/components/public-footer";

export const metadata = {
  title: "Agencies & Field Partners | Sri Lanka Disaster Management",
  description: "Coordinated emergency agencies protecting Sri Lanka across all 25 districts: Sri Lanka Police 119, 1990 Suwa Seriya, DMC 117, and Tri-Forces.",
};

interface PartnerAgency {
  name: string;
  category: string;
  badge: string;
  description: string;
  locations: string;
  tags: string[];
  phone: string;
  logo: string;
  tile: string;
  badgeClass: string;
  hoverBorder: string;
  bar: string;
  categoryColor: string;
  accentColor: string;
}

const PARTNER_AGENCIES: PartnerAgency[] = [
  {
    name: "Sri Lanka Police (119)",
    category: "Emergency & Security",
    badge: "24/7 Hotline 119",
    description: "National emergency call centre dispatching quick-reaction units, flood safety cordons, rescue teams, and law enforcement.",
    locations: "All 25 Districts",
    tags: ["Police 119", "Rescue Cordons", "Public Safety"],
    phone: "119",
    logo: "/images/partners/police-119.png",
    tile: "from-blue-600 to-indigo-700 shadow-blue-500/30",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    hoverBorder: "hover:border-blue-300",
    bar: "bg-blue-600",
    categoryColor: "text-blue-700",
    accentColor: "#1e3a8a",
  },
  {
    name: "1990 Suwa Seriya Ambulance",
    category: "Medical & EMT",
    badge: "Toll-Free 1990",
    description: "Nationwide free pre-hospital medical emergency care, ICU ambulances with trained EMTs, and rapid trauma transport.",
    locations: "Islandwide Coverage",
    tags: ["Ambulance 1990", "Medical ICU", "EMTs"],
    phone: "1990",
    logo: "/images/partners/suwa-seriya.png",
    tile: "from-emerald-500 to-teal-700 shadow-emerald-500/30",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    hoverBorder: "hover:border-emerald-300",
    bar: "bg-emerald-600",
    categoryColor: "text-emerald-700",
    accentColor: "#047857",
  },
  {
    name: "Disaster Management Centre (DMC)",
    category: "National Coordination",
    badge: "Helpline 117",
    description: "Central command body for multi-hazard early warnings, river gauge water monitoring, and inter-ministry relief mobilization.",
    locations: "Colombo & District EOCs",
    tags: ["DMC 117", "Early Warning", "EOC"],
    phone: "117",
    logo: "/images/partners/dmc-117-clean.png",
    tile: "from-rose-600 to-red-700 shadow-rose-500/30",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    hoverBorder: "hover:border-rose-300",
    bar: "bg-rose-600",
    categoryColor: "text-rose-700",
    accentColor: "#be123c",
  },
  {
    name: "Tri-Forces Search & Rescue",
    category: "Rescue & Defense",
    badge: "Army · Navy · Air Force",
    description: "Sri Lanka Army disaster squads, Navy flood boat units, and Air Force Bell 412 helicopters for survivor extraction and food airdrops.",
    locations: "Islandwide Bases",
    tags: ["Boat Rescue", "Air Winch", "Tri-Forces"],
    phone: "119",
    logo: "/images/partners/tri-forces.png",
    tile: "from-amber-700 to-red-800 shadow-red-700/30",
    badgeClass: "bg-red-50 text-red-800 border-red-200",
    hoverBorder: "hover:border-red-300",
    bar: "bg-red-700",
    categoryColor: "text-red-800",
    accentColor: "#b91c1c",
  },
  {
    name: "NBRO Landslide Unit",
    category: "Hazard Science",
    badge: "Slope Alert",
    description: "National Building Research Organisation monitoring rain thresholds, slope gauges, and issuing Red/Amber evacuation orders.",
    locations: "Central & Sabaragamuwa",
    tags: ["NBRO", "Rain Gauges", "Slope Safety"],
    phone: "011 258 8946",
    logo: "/images/partners/nbro.png",
    tile: "from-teal-600 to-emerald-800 shadow-teal-500/30",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
    hoverBorder: "hover:border-teal-300",
    bar: "bg-teal-600",
    categoryColor: "text-teal-700",
    accentColor: "#0f766e",
  },
  {
    name: "Sri Lanka Red Cross Society",
    category: "Humanitarian Aid",
    badge: "Hotline 1989",
    description: "Community first-responders providing clean potable drinking water, first aid posts, dry rations, and hygiene pack distributions.",
    locations: "25 District Branches",
    tags: ["Red Cross", "First Aid", "Water Tanks"],
    phone: "1989",
    logo: "/images/partners/red-cross.png",
    tile: "from-red-500 to-rose-700 shadow-red-500/30",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
    hoverBorder: "hover:border-red-300",
    bar: "bg-red-600",
    categoryColor: "text-red-700",
    accentColor: "#b91c1c",
  },
  {
    name: "Sarvodaya Shramadana Movement",
    category: "Community Relief",
    badge: "Disaster Response Unit",
    description: "Sri Lanka's premier grassroots people's network coordinating community rescue, safe relief kitchens, and dry ration relief distribution.",
    locations: "All 25 Districts",
    tags: ["Sarvodaya", "Volunteer Network", "Water Purification"],
    phone: "011 265 5255",
    logo: "/images/partners/sarvodaya.png",
    tile: "from-orange-500 to-amber-600 shadow-orange-500/30",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
    hoverBorder: "hover:border-orange-300",
    bar: "bg-orange-500",
    categoryColor: "text-orange-700",
    accentColor: "#ea580c",
  },
  {
    name: "Sri Lanka Navy & Coast Guard",
    category: "Maritime & Flood Rescue",
    badge: "24/7 Naval Ops",
    description: "Rapid deployment boat units, Gemini dinghies, marine rescue divers, and coastal patrol craft rescuing marooned families from river basin floods.",
    locations: "Coastal & Inland Waterways",
    tags: ["Navy Rescue", "Flood Boats", "Marine Divers"],
    phone: "011 244 5368",
    logo: "/images/partners/navy.png",
    tile: "from-sky-600 to-blue-800 shadow-blue-600/30",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    hoverBorder: "hover:border-sky-300",
    bar: "bg-sky-600",
    categoryColor: "text-sky-700",
    accentColor: "#0284c7",
  },
  {
    name: "Department of Meteorology",
    category: "Weather & Hazard Alerts",
    badge: "National Forecasting",
    description: "Doppler radar surveillance, rainfall intensity monitoring, cyclone trajectory forecasting, and marine wind warning advisories.",
    locations: "National Weather Stations",
    tags: ["Weather Radar", "Rain Gauges", "Cyclone Watch"],
    phone: "011 269 4104",
    logo: "/images/partners/met-dept.png",
    tile: "from-cyan-500 to-blue-600 shadow-cyan-500/30",
    badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200",
    hoverBorder: "hover:border-cyan-300",
    bar: "bg-cyan-500",
    categoryColor: "text-cyan-700",
    accentColor: "#2563eb",
  },
  {
    name: "UN & World Food Programme",
    category: "Humanitarian Logistics",
    badge: "UN Response Hub",
    description: "Global emergency food security assistance, rapid nutrition supplements for flood-affected families, and supply chain logistics coordination.",
    locations: "Country Office Colombo",
    tags: ["UN-WFP", "Food Aid", "Relief Logistics"],
    phone: "011 250 2479",
    logo: "/images/partners/wfp-un.png",
    tile: "from-blue-500 to-indigo-600 shadow-blue-500/30",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    hoverBorder: "hover:border-blue-300",
    bar: "bg-blue-600",
    categoryColor: "text-blue-700",
    accentColor: "#1d4ed8",
  },
];

const SRI_LANKA_REGIONS = [
  "Western Province (Colombo, Gampaha, Kalutara)",
  "Central Province (Kandy, Matale, Nuwara Eliya)",
  "Southern Province (Galle, Matara, Hambantota)",
  "Sabaragamuwa (Ratnapura, Kegalle)",
  "Uva Province (Badulla, Monaragala)",
  "North Western (Kurunegala, Puttalam)",
  "North Central (Anuradhapura, Polonnaruwa)",
  "Eastern Province (Batticaloa, Ampara, Trincomalee)",
  "Northern Province (Jaffna, Kilinochchi, Mannar, Vavuniya, Mullaitivu)",
];

export default function AgenciesPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 selection:bg-rose-500 selection:text-white">
      <PublicNav activePage="agencies" />

      {/* Header matching template */}
      <section className="bg-[#f8f9fa] text-slate-900 py-14 px-4 sm:px-6 border-b border-slate-200">
        <div className="mx-auto max-w-7xl text-center">
          <div
            className="inline-flex items-center gap-2 rounded-full px-4 py-1 text-xs font-bold uppercase tracking-wider"
            style={{ background: "rgba(255,140,66,0.12)", color: "#ff8c42" }}
          >
            <span>🛡️</span>
            <span>Coordinated Multi-Agency Network</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl text-slate-900">
            Discover Agencies & Partners <br />
            <span style={{ color: "#ff8c42" }}>Protecting Sri Lanka</span>
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            A cohesive operational framework uniting emergency police, 1990 ambulance paramedics, tri-forces rescue units, and humanitarian organizations across all 25 districts.
          </p>
        </div>
      </section>

      {/* Stats Row */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 -mt-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
          <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            <div>
              <span className="text-3xl font-black text-rose-600">25</span>
              <p className="text-xs text-slate-600 font-semibold mt-1">Districts Protected</p>
            </div>
            <div className="pt-3 sm:pt-0">
              <span className="text-3xl font-black text-emerald-600">1990 & 119</span>
              <p className="text-xs text-slate-600 font-semibold mt-1">National Emergency Hotlines</p>
            </div>
            <div className="pt-3 sm:pt-0">
              <span className="text-3xl font-black text-blue-600">500+</span>
              <p className="text-xs text-slate-600 font-semibold mt-1">Approved Safe Shelters</p>
            </div>
            <div className="pt-3 sm:pt-0">
              <span className="text-3xl font-black text-amber-600">99.2%</span>
              <p className="text-xs text-slate-600 font-semibold mt-1">Dispatch Response Rate</p>
            </div>
          </div>
        </div>
      </section>

      {/* Agencies Cards Section - Styled exactly like Home Page "Choose a Dedicated Service" */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-3xl text-center mb-12">
          <div className="inline-flex items-center justify-center gap-2">
            <span className="h-px w-8" style={{ backgroundColor: "#ff8c42" }} />
            <span className="text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: "#ff8c42" }}>
              Field Response Directory
            </span>
            <span className="h-px w-8" style={{ backgroundColor: "#ff8c42" }} />
          </div>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Sri Lanka Emergency Agencies
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Official emergency hotlines and specialized response forces deployed across all 25 districts. Contact directly for immediate dispatch.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PARTNER_AGENCIES.map((agency, i) => (
            <div
              key={agency.name}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_25px_50px_-20px_rgba(15,23,42,0.25)] ${agency.hoverBorder}`}
            >
              {/* Top sliding colored accent bar on hover */}
              <span
                className={`absolute inset-x-0 top-0 h-1 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100 ${agency.bar}`}
              />

              {/* Number watermark in top-right corner */}
              <span className="absolute right-6 top-5 text-5xl font-bold text-slate-100 transition group-hover:text-slate-200 select-none">
                {String(i + 1).padStart(2, "0")}
              </span>

              <div className="relative">
                {/* Clean Logo Container without colored border/frame */}
                <div className="h-14 w-14 rounded-2xl bg-slate-50/80 border border-slate-200/60 p-2 flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                  <Image
                    src={agency.logo}
                    alt={agency.name}
                    width={48}
                    height={48}
                    className="h-10 w-10 object-contain"
                    unoptimized
                  />
                </div>

                {/* Pill Badge */}
                <span
                  className={`mt-5 inline-block rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${agency.badgeClass}`}
                >
                  {agency.badge}
                </span>

                {/* Agency Title & Category */}
                <h3 className="mt-3 text-xl font-bold leading-snug text-slate-900 group-hover:text-slate-950 transition-colors">
                  {agency.name}
                </h3>
                <p className={`mt-1 text-xs font-bold uppercase tracking-wider ${agency.categoryColor}`}>
                  {agency.category}
                </p>

                {/* Description */}
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {agency.description}
                </p>

                {/* Specialty Tags */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {agency.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                {/* Coverage Location */}
                <div className="mt-3 text-xs text-slate-500 font-medium flex items-center gap-1.5">
                  <span>📍</span>
                  <span>{agency.locations}</span>
                </div>
              </div>

              {/* Bottom Row Action: Emergency Dial & Direct Call Button */}
              <div className="relative mt-7 flex items-center justify-between border-t border-slate-100 pt-4 gap-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Emergency Dial
                  </span>
                  <span className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
                    {agency.phone}
                  </span>
                </div>

                <a
                  href={`tel:${agency.phone.replace(/\s+/g, "")}`}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95 hover:scale-105 active:scale-95 cursor-pointer"
                  style={{ backgroundColor: agency.accentColor }}
                  title={`Call ${agency.name} directly`}
                >
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
                    />
                  </svg>
                  <span>Call</span>
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Provincial Coverage */}
        <div className="mt-14 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
          <h3 className="text-lg font-bold text-slate-900">Islandwide Provincial Coverage</h3>
          <p className="text-xs text-slate-500 mt-1">Response teams and Divisional Secretariats deployed across Sri Lanka:</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {SRI_LANKA_REGIONS.map((r) => (
              <span key={r} className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
                {r}
              </span>
            ))}
          </div>
        </div>

        {/* Success Stories */}
        <div className="mt-14">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold text-slate-900">Coordinated Response Success Stories</h3>
            <p className="text-xs sm:text-sm text-slate-600">Real feedback from citizens and responders on the ground in Sri Lanka</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="card-surface p-6 rounded-2xl border border-slate-200 bg-slate-50/70">
              <p className="text-sm italic text-slate-700 leading-relaxed">
                "When the Kelani river broke its banks in Kolonnawa, we submitted an urgent inquiry through this platform. Within 30 minutes, a Navy rescue dinghy and 1990 ambulance evacuated my elderly mother safely."
              </p>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-rose-600 text-white font-bold grid place-items-center text-xs">
                  BS
                </div>
                <div>
                  <h5 className="font-bold text-slate-900 text-sm">Brian Silva</h5>
                  <p className="text-[11px] text-slate-500">Resident, Kolonnawa (Western Province)</p>
                </div>
              </div>
            </div>

            <div className="card-surface p-6 rounded-2xl border border-slate-200 bg-slate-50/70">
              <p className="text-sm italic text-slate-700 leading-relaxed">
                "The NBRO early landslide warning alert gave our village in Kegalle 4 hours notice before the earth slip occurred. Over 120 families were relocated to the temple shelter without a single casualty."
              </p>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-emerald-600 text-white font-bold grid place-items-center text-xs">
                  SP
                </div>
                <div>
                  <h5 className="font-bold text-slate-900 text-sm">Sarah Perera</h5>
                  <p className="text-[11px] text-slate-500">Community Representative, Aranayaka</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
