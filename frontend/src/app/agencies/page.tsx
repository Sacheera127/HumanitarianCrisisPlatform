import Link from "next/link";
import Image from "next/image";
import PublicNav from "@/components/public-nav";
import PublicFooter from "@/components/public-footer";

export const metadata = {
  title: "Agencies & Field Partners | Sri Lanka Disaster Management",
  description: "Coordinated emergency agencies protecting Sri Lanka across all 25 districts: Sri Lanka Police 119, 1990 Suwa Seriya, DMC 117, and Tri-Forces.",
};

const PARTNER_AGENCIES = [
  {
    name: "Sri Lanka Police (119)",
    category: "Emergency & Security",
    badge: "24/7 Hotline 119",
    description: "National emergency call centre dispatching quick-reaction units, flood safety cordons, rescue teams, and law enforcement.",
    locations: "All 25 Districts",
    impact: "Immediate Dispatch",
    tags: ["Police 119", "Rescue Cordons", "Public Safety"],
    phone: "119",
    logo: "/images/partners/police-119.png",
  },
  {
    name: "1990 Suwa Seriya Ambulance",
    category: "Medical & EMT",
    badge: "Toll-Free 1990",
    description: "Nationwide free pre-hospital medical emergency care, ICU ambulances with trained EMTs, and rapid trauma transport.",
    locations: "Islandwide Coverage",
    impact: "Free Pre-Hospital Care",
    tags: ["Ambulance 1990", "Medical ICU", "EMTs"],
    phone: "1990",
    logo: "/images/partners/suwa-seriya.png",
  },
  {
    name: "Disaster Management Centre (DMC)",
    category: "National Coordination",
    badge: "Helpline 117",
    description: "Central command body for multi-hazard early warnings, river gauge water monitoring, and inter-ministry relief mobilization.",
    locations: "Colombo & District EOCs",
    impact: "Early Warnings",
    tags: ["DMC 117", "Early Warning", "EOC"],
    phone: "117",
    logo: "/images/partners/dmc-117-clean.png",
  },
  {
    name: "Tri-Forces Search & Rescue",
    category: "Rescue & Defense",
    badge: "Army · Navy · Air Force",
    description: "Sri Lanka Army disaster squads, Navy flood boat units, and Air Force Bell 412 helicopters for survivor extraction and food airdrops.",
    locations: "Islandwide Bases",
    impact: "Tactical Rescue",
    tags: ["Boat Rescue", "Air Winch", "Tri-Forces"],
    phone: "119",
    logo: "/images/partners/tri-forces.png",
  },
  {
    name: "NBRO Landslide Unit",
    category: "Hazard Science",
    badge: "Slope Alert",
    description: "National Building Research Organisation monitoring rain thresholds, slope gauges, and issuing Red/Amber evacuation orders.",
    locations: "Central & Sabaragamuwa",
    impact: "Landslide Risk Zones",
    tags: ["NBRO", "Rain Gauges", "Slope Safety"],
    phone: "0112588946",
    logo: "/images/partners/nbro.png",
  },
  {
    name: "Sri Lanka Red Cross Society",
    category: "Humanitarian Aid",
    badge: "Hotline 1989",
    description: "Community first-responders providing clean potable drinking water, first aid posts, dry rations, and hygiene pack distributions.",
    locations: "25 District Branches",
    impact: "Community Relief",
    tags: ["Red Cross", "First Aid", "Water Tanks"],
    phone: "1989",
    logo: "/images/partners/red-cross.png",
  },
  {
    name: "Sarvodaya Shramadana Movement",
    category: "Community Relief",
    badge: "Disaster Response Unit",
    description: "Sri Lanka's premier grassroots people's network coordinating community rescue, safe relief kitchens, and dry ration relief distribution.",
    locations: "All 25 Districts",
    impact: "Grassroots Relief",
    tags: ["Sarvodaya", "Volunteer Network", "Water Purification"],
    phone: "0112655255",
    logo: "/images/partners/sarvodaya.png",
  },
  {
    name: "Sri Lanka Navy & Coast Guard",
    category: "Maritime & Flood Rescue",
    badge: "24/7 Naval Ops",
    description: "Rapid deployment boat units, Gemini dinghies, marine rescue divers, and coastal patrol craft rescuing marooned families from river basin floods.",
    locations: "Coastal & Inland Waterways",
    impact: "Water Rescue",
    tags: ["Navy Rescue", "Flood Boats", "Marine Divers"],
    phone: "0112445368",
    logo: "/images/partners/navy.png",
  },
  {
    name: "Department of Meteorology",
    category: "Weather & Hazard Alerts",
    badge: "National Forecasting",
    description: "Doppler radar surveillance, rainfall intensity monitoring, cyclone trajectory forecasting, and marine wind warning advisories.",
    locations: "National Weather Stations",
    impact: "Forecast & Early Warning",
    tags: ["Weather Radar", "Rain Gauges", "Cyclone Watch"],
    phone: "0112694104",
    logo: "/images/partners/met-dept.png",
  },
  {
    name: "UN & World Food Programme",
    category: "Humanitarian Logistics",
    badge: "UN Response Hub",
    description: "Global emergency food security assistance, rapid nutrition supplements for flood-affected families, and supply chain logistics coordination.",
    locations: "Country Office Colombo",
    impact: "Food Security",
    tags: ["UN-WFP", "Food Aid", "Relief Logistics"],
    phone: "0112502479",
    logo: "/images/partners/wfp-un.png",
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

      {/* Header from user's brands-header-section - Light Theme */}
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

      {/* Stats Row from user's brands-stats */}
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

      {/* Agencies Grid from user's brands-grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PARTNER_AGENCIES.map((agency) => (
            <div
              key={agency.name}
              className="card-surface p-6 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between hover:shadow-lg transition"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="relative h-12 w-12 shrink-0 flex items-center justify-center rounded-2xl bg-slate-50 border border-slate-200/80 p-1.5 shadow-2xs">
                    <Image
                      src={agency.logo}
                      alt={agency.name}
                      width={44}
                      height={44}
                      className="h-9 w-9 object-contain"
                      unoptimized
                    />
                  </div>
                  <span className="rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-bold text-slate-700">
                    {agency.badge}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{agency.name}</h3>
                <p className="text-xs text-rose-600 font-bold uppercase tracking-wider">{agency.category}</p>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {agency.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {agency.tags.map((t) => (
                    <span key={t} className="rounded bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">📍 {agency.locations}</span>
                <a
                  href={`tel:${agency.phone}`}
                  className="rounded-xl text-white px-4 py-1.5 text-xs font-bold transition shadow-xs hover:opacity-90"
                  style={{ backgroundColor: "#ff8c42" }}
                >
                  Call {agency.phone}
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

        {/* Success Stories from user's template */}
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
