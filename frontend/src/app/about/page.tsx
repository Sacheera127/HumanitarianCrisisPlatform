import PublicNav from "@/components/public-nav";
import PublicFooter from "@/components/public-footer";

export const metadata = {
  title: "About Us & Leadership Team | Sri Lanka Disaster Management",
  description: "Meet the engineers, operations leads, and technical architects behind the Sri Lanka Disaster Management & Emergency Response System.",
};

const LEADERSHIP_TEAM = [
  {
    name: "Madhawa Aravinda",
    role: "Lead Systems & Emergency Tech Architect",
    initials: "MA",
    github: "https://github.com/madhawaaravinda05-dotco/",
    linkedin: "https://www.linkedin.com/in/madhawa-molagoda-519432395",
    instagram: "https://www.instagram.com/aravinda_molagoda/",
  },
  {
    name: "Chamath Jayasekara",
    role: "Operations & Crisis Logistics Lead",
    initials: "CJ",
    github: "https://github.com/chamathjayasekara/",
    linkedin: "https://www.linkedin.com/in/chamath-jayasekara-a5241a324/",
    instagram: "https://www.instagram.com/chamath_frenzzy/",
  },
  {
    name: "Sacheera Nimesh",
    role: "Field Response & Shelter Coordinator",
    initials: "SN",
    github: "https://github.com/Sacheera127/",
    linkedin: "https://www.linkedin.com/in/sacheera-nimesh-38a5b638b/",
    instagram: "https://www.instagram.com/sacheera_nimesh/",
  },
  {
    name: "Yohan Wimalasooriya",
    role: "CTO & Communications Infrastructure",
    initials: "YW",
    github: "https://github.com/YohanWimalasooriya/",
    linkedin: "#",
    instagram: "https://www.instagram.com/_primeyohan?igsh=bjVhc3pkODRxd2w5/",
  },
  {
    name: "Vikum Welagedara",
    role: "COO & Rapid Deployment Director",
    initials: "VW",
    github: "#",
    linkedin: "#",
    instagram: "#",
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 selection:bg-rose-500 selection:text-white">
      <PublicNav activePage="about" />

      {/* Hero Section from user's about-hero - Light Theme */}
      <section className="bg-[#f8f9fa] text-slate-900 py-16 px-4 sm:px-6 border-b border-slate-200">
        <div className="mx-auto max-w-7xl text-center">
          <div
            className="inline-flex items-center gap-2 rounded-full px-4 py-1 text-xs font-bold uppercase tracking-wider"
            style={{ background: "rgba(255,140,66,0.12)", color: "#ff8c42" }}
          >
            <span>👥</span>
            <span>About SL-DMS</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl text-slate-900">
            About Sri Lanka <br />
            <span style={{ color: "#ff8c42" }}>Disaster Management System</span>
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            We are on a mission to simplify crisis response, eliminate emergency dispatch delays, and ensure no citizen in Sri Lanka is left without food, shelter, or medical attention during catastrophes.
          </p>
        </div>
      </section>

      {/* Story Section from user's our-story */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="badge px-3 py-1.5 text-xs font-bold rounded-full bg-amber-100 text-amber-900 border border-amber-300">
              🌱 SINCE 2026 · MISSION DRIVEN
            </span>
            <h2 className="mt-4 text-3xl font-extrabold text-slate-900 sm:text-4xl">
              Built by responders, <br />
              <span className="text-rose-600">for Sri Lanka's safety.</span>
            </h2>
            <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
              Frustrated by clunky spreadsheets, phone line congestion, and delayed relief supplies during extreme monsoons, our founders engineered a unified disaster coordination platform. SL-DMS directly connects distressed citizens with Sri Lanka Police (119), 1990 Suwa Seriya Ambulances, the Disaster Management Centre (117), and tri-forces rescue teams.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-rose-100 text-rose-600 grid place-items-center font-bold text-xl">
                  ✓
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-xl">99.9%</h4>
                  <p className="text-xs text-slate-500 font-medium">Uptime SLA</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-emerald-100 text-emerald-600 grid place-items-center font-bold text-xl">
                  ✓
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-xl">25 Districts</h4>
                  <p className="text-xs text-slate-500 font-medium">Full Coverage</p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 text-sm italic text-slate-600">
              "We believe emergency coordination should be immediate, auditable, and accessible to every family in Sri Lanka."
            </div>
          </div>

          {/* Mission & Vision Cards from user's mission-vision */}
          <div className="space-y-4">
            <div className="card-surface p-6 rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="text-3xl">🎯</div>
              <h3 className="mt-3 text-lg font-bold text-slate-900">Our Mission</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                To eliminate response delays in times of emergency, empowering first responders and citizens with accountable AI triage, verified shelter locators, and rapid 1990 ambulance dispatch.
              </p>
            </div>

            <div className="card-surface p-6 rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="text-3xl">👁️</div>
              <h3 className="mt-3 text-lg font-bold text-slate-900">Our Vision</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                A resilient Sri Lanka where every citizen in peril—regardless of province, ethnicity, or language—is reached with life-saving rescue, medical attention, and dignity within minutes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section from user's values */}
      <section className="bg-slate-100/70 py-14 px-4 sm:px-6 border-y border-slate-200">
        <div className="mx-auto max-w-7xl text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            🟠 Values That Drive Our Operations
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-xl mx-auto">
            Principles we strictly uphold in every emergency response.
          </p>

          <div className="mt-8 grid gap-6 sm:grid-cols-3 text-left">
            <div className="card-surface p-6 rounded-2xl border border-slate-200 bg-white">
              <div className="text-2xl mb-2">🤝</div>
              <h4 className="font-bold text-slate-900 text-base">Integrity & Zero Bias</h4>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                Aid is allocated based strictly on vulnerability, urgent medical criteria, and geo-hazard threats—no exceptions.
              </p>
            </div>

            <div className="card-surface p-6 rounded-2xl border border-slate-200 bg-white">
              <div className="text-2xl mb-2">💡</div>
              <h4 className="font-bold text-slate-900 text-base">Accountable Innovation</h4>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                Machine learning scores urgency, but critical life-and-death decisions always require authorized human approval.
              </p>
            </div>

            <div className="card-surface p-6 rounded-2xl border border-slate-200 bg-white">
              <div className="text-2xl mb-2">👥</div>
              <h4 className="font-bold text-slate-900 text-base">Citizen-First Compassion</h4>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                We design for citizens in distress: zero unnecessary login friction, instant hotlines, and multilingual SMS updates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Leadership Team from user's team section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
            🧠 Meet the Operations Minds
          </h2>
          <p className="text-base text-slate-600 mt-2">
            The dedicated team of engineers, crisis logistics specialists, and technical architects driving the Sri Lanka Disaster Management System.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {LEADERSHIP_TEAM.map((member) => (
            <div
              key={member.name}
              className="card-surface p-5 text-center rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
            >
              <div className="relative mx-auto h-24 w-24 overflow-hidden rounded-full ring-4 ring-slate-100 bg-gradient-to-br from-rose-500 via-rose-600 to-amber-500 grid place-items-center text-white text-xl font-black shadow-inner">
                {member.initials}
              </div>
              <h4 className="mt-4 font-bold text-slate-900 text-base">{member.name}</h4>
              <p className="text-xs text-rose-600 font-semibold mt-1 leading-snug">{member.role}</p>

              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-center gap-3 text-slate-500 text-xs font-semibold">
                {member.linkedin !== "#" && (
                  <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-rose-600">
                    LinkedIn
                  </a>
                )}
                {member.github !== "#" && (
                  <a href={member.github} target="_blank" rel="noopener noreferrer" className="hover:text-rose-600">
                    GitHub
                  </a>
                )}
                {member.instagram !== "#" && (
                  <a href={member.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-rose-600">
                    Instagram
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
