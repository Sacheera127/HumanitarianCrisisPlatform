import PublicNav from "@/components/public-nav";
import PublicFooter from "@/components/public-footer";

export const metadata = {
  title: "Emergency Contacts & Helplines | 119 · 1990 | Sri Lanka",
  description: "Official 24/7 emergency hotlines for Sri Lanka: Sri Lanka Police 119, Suwa Seriya Ambulance 1990, DMC 117, Fire 110, and Red Cross 1989.",
};

const EMERGENCY_NUMBERS = [
  {
    number: "1990",
    name: "Suwa Seriya Pre-Hospital Ambulance",
    category: "Medical Emergencies & Trauma",
    description: "Free government-supported nationwide ambulance service with trained EMTs, defibrillators, oxygen, and ICU telemetry.",
    badge: "Free 24/7 Islandwide",
    color: "emerald",
    icon: "🚑",
  },
  {
    number: "119",
    name: "Sri Lanka Police Emergency Call Centre",
    category: "Police Dispatch & Tactical Rescue",
    description: "Immediate emergency police dispatch, rescue coordination with the tri-forces, flood barricades, and public safety cordons.",
    badge: "Toll-Free 24/7",
    color: "rose",
    icon: "🚨",
  },
  {
    number: "117",
    name: "Disaster Management Centre (DMC)",
    category: "Disaster Early Warning & Alerts",
    description: "National early warnings for floods, tsunamis, heavy rain, cyclone paths, and river water level status updates.",
    badge: "Official DMC Hotline",
    color: "amber",
    icon: "📞",
  },
  {
    number: "110",
    name: "Fire & Rescue Service",
    category: "Fire, Water Rescue & Extrication",
    description: "Municipal fire services, urban search and rescue, boat deployments, and structural collapse extraction.",
    badge: "24/7 Urban Rescue",
    color: "red",
    icon: "🚒",
  },
  {
    number: "1989",
    name: "Sri Lanka Red Cross Society",
    category: "Humanitarian Relief & First Aid",
    description: "Community first aid posts, potable drinking water tanker dispatch, and family emergency shelter assistance.",
    badge: "Humanitarian Hotline",
    color: "blue",
    icon: "🏥",
  },
  {
    number: "011 258 8946",
    name: "NBRO Landslide Early Warning Unit",
    category: "Landslide & Slope Hazards",
    description: "National Building Research Organisation desk for earth slip warnings, slope cracks, and red evacuation advisories.",
    badge: "Geotechnical Science",
    color: "teal",
    icon: "⛰️",
  },
];

export default function ContactsPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 selection:bg-rose-500 selection:text-white">
      <PublicNav activePage="contacts" />

      {/* Header - Light Theme */}
      <section className="bg-[#f8f9fa] text-slate-900 py-14 px-4 sm:px-6 border-b border-slate-200">
        <div className="mx-auto max-w-7xl text-center">
          <div
            className="inline-flex items-center gap-2 rounded-full px-4 py-1 text-xs font-bold uppercase tracking-wider"
            style={{ background: "rgba(255,140,66,0.12)", color: "#ff8c42" }}
          >
            <span>📞</span>
            <span>Official National Emergency Directory</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl text-slate-900">
            Sri Lanka Emergency Contacts <br />
            <span style={{ color: "#ff8c42" }}>Hotlines: 119 & 1990</span>
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            In life-threatening situations, dial directly. All national emergency lines operate 24 hours a day, 7 days a week, toll-free across all mobile networks and landlines in Sri Lanka.
          </p>
        </div>
      </section>

      {/* Featured Emergency Numbers Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {EMERGENCY_NUMBERS.map((item) => (
            <div
              key={item.number}
              className="card-surface p-6 rounded-3xl border border-slate-200 bg-white flex flex-col justify-between shadow-xs hover:shadow-md transition"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{item.icon}</span>
                  <span className="rounded-full bg-slate-100 border border-slate-200 px-3 py-0.5 text-xs font-bold text-slate-700">
                    {item.badge}
                  </span>
                </div>

                <div className="mt-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
                    {item.category}
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 mt-1">{item.name}</h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Dial Number:</div>
                  <div className="text-2xl font-black text-slate-900">{item.number}</div>
                </div>

                <a
                  href={`tel:${item.number.replace(/\s+/g, "")}`}
                  className="rounded-2xl bg-rose-600 hover:bg-rose-500 text-white px-5 py-2.5 text-xs font-extrabold shadow-sm transition"
                >
                  Call Now
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Guidance Box */}
        <div className="mt-12 rounded-3xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8">
          <h4 className="text-base font-bold text-amber-950 flex items-center gap-2">
            <span>⚠️</span>
            <span>Emergency Calling Guidelines in Sri Lanka</span>
          </h4>
          <ul className="mt-3 space-y-2 text-xs sm:text-sm text-amber-900">
            <li>• <strong>Stay Calm & Clear:</strong> Clearly state your District, Divisional Secretariat, nearest landmark, and Grama Niladhari division.</li>
            <li>• <strong>State Medical Needs:</strong> If there are injured, pregnant mothers, or infants, inform the 1990 dispatcher immediately.</li>
            <li>• <strong>Phone Battery:</strong> In flood zones, preserve your mobile battery by keeping calls short and updating your location.</li>
          </ul>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
