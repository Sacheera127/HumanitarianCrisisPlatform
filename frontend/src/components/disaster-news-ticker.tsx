"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";

export interface DisasterNewsItem {
  id: string;
  year: string;
  date: string;
  category: string;
  categoryColor: string;
  severity: string;
  title: string;
  sinhalaTitle: string;
  location: string;
  summary: string;
  fullStory: string;
  image: string;
  impactStats: { label: string; value: string }[];
  agencies: string[];
  keyLesson: string;
}

const SRI_LANKA_DISASTER_NEWS: DisasterNewsItem[] = [
  {
    id: "tsunami-2004",
    year: "2004",
    date: "December 26, 2004",
    category: "Tsunami Catastrophe",
    categoryColor: "bg-rose-100 text-rose-700 border-rose-300",
    severity: "Level 5 National Catastrophe",
    title: "The Great Indian Ocean Boxing Day Tsunami",
    sinhalaTitle: "2004 මහා සුනාමි ඛේදවාචකය සහ වෙරළබඩ ව්‍යසනය",
    location: "Coastal Belt (Galle, Matara, Hambantota, Ampara, Batticaloa, Jaffna)",
    summary:
      "A 9.1 magnitude mega-thrust undersea earthquake off Sumatra triggered catastrophic 10m tsunami waves crashing into two-thirds of Sri Lanka's coastline within two hours.",
    fullStory:
      "On the morning of 26th December 2004 at 8:30 AM local time, towering waves pulverized over 1,000 kilometers of coastal Sri Lanka. In addition to coastal towns like Galle, Peraliya, and Kalmunai, the famous Queen of the Sea (Samudra Devi) passenger train was engulfed. The disaster led to the enactment of the Sri Lanka Disaster Management Act No. 13 of 2005 and founded the national Disaster Management Centre (DMC) and modern ocean wave monitoring stations.",
    image: "/images/sl-tsunami-recovery.jpg",
    impactStats: [
      { label: "Fatalities", value: "35,322+" },
      { label: "Displaced Citizens", value: "500,000+" },
      { label: "Houses Destroyed", value: "100,000+" },
      { label: "Districts Affected", value: "14 of 25" },
    ],
    agencies: ["Disaster Management Centre (DMC)", "Sri Lanka Red Cross", "Sri Lanka Navy & Army", "Police 119"],
    keyLesson:
      "Highlighted the absolute requirement for unified coastal early-warning sirens, real-time satellite telemetry, and standardized disaster shelter registries.",
  },
  {
    id: "aranayake-2016",
    year: "2016",
    date: "May 17, 2016",
    category: "Mega Landslide",
    categoryColor: "bg-amber-100 text-amber-800 border-amber-300",
    severity: "Catastrophic Slope Failure",
    title: "Aranayake Samasara Hill Landslide Tragedy",
    sinhalaTitle: "අරණායක සාමසර කන්ද මහා නායයෑමේ ඛේදවාචකය",
    location: "Aranayake, Kegalle District (Sabaragamuwa Province)",
    summary:
      "Torrential tropical rainfall exceeding 350mm within 24 hours triggered a massive geological collapse of Samasara Hill, burying three entire villages under deep mud and rock.",
    fullStory:
      "Continuous torrential downpours caused the slope of Samasara Mountain to give way in three successive catastrophic debris flows. Siripura, Pallebage, and Elagipitiya villages were submerged within minutes. Sri Lanka Army Special Forces, dog squads, and Red Cross volunteers conducted round-the-clock rescue amidst ongoing secondary slip risks. This incident accelerated NBRO's nationwide automated rain gauge network and early evacuation warning sirens.",
    image: "/images/sl-landslide-rescue.jpg",
    impactStats: [
      { label: "Lives Lost & Missing", value: "127+" },
      { label: "Families Rescued", value: "1,700+" },
      { label: "Mud Depth", value: "Up to 30 Feet" },
      { label: "Villages Submerged", value: "3 Settlements" },
    ],
    agencies: ["NBRO Landslide Unit", "Sri Lanka Army Commandos", "Sri Lanka Red Cross Society", "Suwa Seriya 1990"],
    keyLesson:
      "Pioneered automated slope hazard thresholds and community-level rain gauge SMS warning alerts in mountainous high-risk terrains.",
  },
  {
    id: "kelani-floods-2016-17",
    year: "2016 - 2017",
    date: "May 2016 & May 2017",
    category: "Basin Inundation",
    categoryColor: "bg-blue-100 text-blue-700 border-blue-300",
    severity: "Major Urban Basin Inundation",
    title: "Kelani River Basin & Southern Mega Monsoon Floods",
    sinhalaTitle: "කැලණි ගංගා ද්‍රෝණිය සහ දකුණු පළාත් මහා ගංවතුර උවදුර",
    location: "Colombo (Kolonnawa, Kaduwela, Wellampitiya), Gampaha, Kalutara, Galle, Matara",
    summary:
      "Record monsoon cloudbursts caused the Kelani and Kalu rivers to crest over critical danger marks, flooding urban and rural settlements with up to 10 feet of water.",
    fullStory:
      "Severe cyclonic atmospheric depressions dumped over 400mm of rain across the Western catchment basins. Urban areas such as Wellampitiya, Sedawatta, and Biyagama remained submerged for over a week, paralyzing water purification plants and substations. Tri-forces rescue squads mobilized 120+ inflatable boats and helicopters for rooftop winching, while community kitchens served hundreds of thousands of displaced families.",
    image: "/images/sl-flood-monitoring.jpg",
    impactStats: [
      { label: "Affected Citizens", value: "650,000+" },
      { label: "Displaced to Camps", value: "230,000+" },
      { label: "Water Level Peak", value: "9.2 Feet" },
      { label: "Hotline Calls/Day", value: "35,000+" },
    ],
    agencies: ["Sri Lanka Navy Flood Squads", "Sri Lanka Air Force (Bell 412)", "DMC Helpline 117", "Sri Lanka Police 119"],
    keyLesson:
      "Emphasized the critical need for a centralized, live digital dispatch dashboard to eliminate duplicated relief calls and pinpoint trapped families on digital GPS maps.",
  },
  {
    id: "central-hills-2023-24",
    year: "2023 - 2024",
    date: "November 2023 & May 2024",
    category: "Flash Floods & Hill Hazard",
    categoryColor: "bg-teal-100 text-teal-800 border-teal-300",
    severity: "High Hazard Flash Emergency",
    title: "Central Highlands Cloudburst & Mountain Pass Disruptions",
    sinhalaTitle: "මධ්‍යම කඳුකරයේ හදිසි වලාකුළු පිපිරුම් සහ නායයෑම් ආපදා",
    location: "Nuwara Eliya, Badulla, Kandy, Ratnapura, Ella, Hatton",
    summary:
      "Sudden localized cloudbursts caused flash floods and cut off key mountain highways, isolating tea estate communities and tourist transit hubs.",
    fullStory:
      "Extreme localized rainfall triggered mudslides along the Ella-Wellawaya, Kandy-Mahiyanganaya, and Hatton-Colombo trunk roads. Railway tracks along the upcountry line were blocked by falling boulders and fallen trees. Rapid deployment teams from the Tri-Forces and civil defense units used heavy earth-moving equipment and drone aerial mapping to clear routes and safely evacuate over 65 stranded communities.",
    image: "/images/sl-hill-country-disaster.jpg",
    impactStats: [
      { label: "Stranded Travelers", value: "12,000+" },
      { label: "Estate Families Safe", value: "3,400+" },
      { label: "Highways Restored", value: "9 Mountain Passes" },
      { label: "Relief Centres", value: "48 Active Shelters" },
    ],
    agencies: ["NBRO Early Warning", "Disaster Management Centre", "Tri-Forces Engineering Squad", "1990 Suwa Seriya"],
    keyLesson:
      "Demonstrated the vital importance of real-time crowd-sourced road blockage reporting and synchronized multi-agency logistics dispatch.",
  },
  {
    id: "suwaseriya-dispatch-2016-present",
    year: "2016 - Present",
    date: "July 2016 – Ongoing",
    category: "National Lifeline Milestone",
    categoryColor: "bg-emerald-100 text-emerald-800 border-emerald-300",
    severity: "Nationwide 24/7 Free EMT Service",
    title: "1990 Suwa Seriya: Free Pre-Hospital Emergency Care",
    sinhalaTitle: "1990 සුවසැරිය: දිවයින පුරා නොමිලේ හදිසි ගිලන්රථ විප්ලවය",
    location: "Islandwide Coverage across all 25 Districts of Sri Lanka",
    summary:
      "Launched to provide free pre-hospital trauma care and emergency transport, 1990 Suwa Seriya became Sri Lanka's foremost first responder during national crises.",
    fullStory:
      "Operating a fleet of 297+ high-dependency ambulances equipped with defibrillators, telemetry, and trained Emergency Medical Technicians (EMTs), 1990 responds to medical crises within an islandwide average of 11.4 minutes. During monsoonal floods and landslides, 1990 ambulances station near high-water marks and coordinate directly with Navy boats to transport critical patients, dialysis victims, and pregnant mothers to safety.",
    image: "/images/sl-1990-suwaseriya.jpg",
    impactStats: [
      { label: "Emergency Missions", value: "1,850,000+" },
      { label: "Average Response Time", value: "11.4 Minutes" },
      { label: "Islandwide Ambulances", value: "297 Units" },
      { label: "Cost to Citizen", value: "100% Free" },
    ],
    agencies: ["1990 Suwa Seriya Ambulance", "Ministry of Health", "Sri Lanka Police 119", "District General Hospitals"],
    keyLesson:
      "Standardized national emergency medical dispatch, proving that technology, rapid triage, and public sector dedication save thousands of lives daily.",
  },
];

export default function DisasterNewsTicker() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedNews, setSelectedNews] = useState<DisasterNewsItem | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const tickerContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll vertically ("ud yata" auto-advance every 4.5 seconds)
  useEffect(() => {
    if (isPaused || selectedNews !== null) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % SRI_LANKA_DISASTER_NEWS.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [isPaused, selectedNews]);

  // Keyboard navigation for popup
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedNews) return;
      if (e.key === "Escape") {
        setSelectedNews(null);
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        const nextIdx = (SRI_LANKA_DISASTER_NEWS.findIndex((n) => n.id === selectedNews.id) + 1) % SRI_LANKA_DISASTER_NEWS.length;
        setSelectedNews(SRI_LANKA_DISASTER_NEWS[nextIdx]);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        const prevIdx = (SRI_LANKA_DISASTER_NEWS.findIndex((n) => n.id === selectedNews.id) - 1 + SRI_LANKA_DISASTER_NEWS.length) % SRI_LANKA_DISASTER_NEWS.length;
        setSelectedNews(SRI_LANKA_DISASTER_NEWS[prevIdx]);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedNews]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + SRI_LANKA_DISASTER_NEWS.length) % SRI_LANKA_DISASTER_NEWS.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % SRI_LANKA_DISASTER_NEWS.length);
  };

  const activeItem = SRI_LANKA_DISASTER_NEWS[currentIndex];

  return (
    <section className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6">
      {/* Header with Sri Lanka National Alert Theme */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-rose-100 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-rose-700 border border-rose-200">
            <span className="h-2 w-2 rounded-full bg-rose-600 animate-pulse"></span>
            <span>Historical Intelligence & Crisis Archive</span>
          </div>
          <h2 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Sri Lanka Disaster Highlights & News Bulletin
          </h2>
          <p className="mt-1 text-sm sm:text-base text-slate-600 max-w-2xl">
            ලංකාවේ සිදුවූ ප්‍රධාන ආපදා සිදුවීම්, ගංවතුර, නායයෑම් සහ මුදාගැනීමේ මෙහෙයුම් පිළිබඳ සවිස්තරාත්මක වාර්තා (Click to popup details).
          </p>
        </div>

        {/* Up / Down Controls ("ud yata" buttons) */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setIsPaused(!isPaused)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition"
            title={isPaused ? "Resume auto-scroll" : "Pause auto-scroll"}
          >
            <span>{isPaused ? "▶ Play" : "⏸ Pause"}</span>
          </button>
          <button
            onClick={handlePrev}
            className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-xs transition hover:border-rose-400"
            title="Previous highlight (Scroll Up)"
            aria-label="Previous News"
          >
            ▲
          </button>
          <button
            onClick={handleNext}
            className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-xs transition hover:border-rose-400"
            title="Next highlight (Scroll Down)"
            aria-label="Next News"
          >
            ▼
          </button>
        </div>
      </div>

      {/* Main Dual-Panel Ticker: Left Spotlight + Right Vertical Scrolling Stream ("ud yata" ticker) */}
      <div className="grid gap-6 lg:grid-cols-12 items-stretch">
        {/* Left Column: Featured Active Spotlight Card */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-md overflow-hidden relative group">
          <div className="relative h-56 sm:h-64 w-full rounded-2xl overflow-hidden bg-slate-100 shadow-inner">
            <Image
              src={activeItem.image}
              alt={activeItem.title}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
            <div className="absolute top-3 left-3 flex flex-wrap gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-black uppercase tracking-wider border shadow-xs ${activeItem.categoryColor}`}>
                {activeItem.year} · {activeItem.category}
              </span>
            </div>
            <div className="absolute bottom-3 left-3 right-3 text-white">
              <span className="text-[11px] font-semibold tracking-wide text-rose-300 uppercase">
                {activeItem.date} · {activeItem.location}
              </span>
              <h3 className="text-lg sm:text-xl font-black leading-tight mt-0.5 line-clamp-2">
                {activeItem.title}
              </h3>
            </div>
          </div>

          <div className="mt-4 flex-1 flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold text-slate-500 mb-1">
                {activeItem.sinhalaTitle}
              </div>
              <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                {activeItem.summary}
              </p>
            </div>

            {/* Quick Metrics & Click to Popup Button */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-rose-600">
                  {activeItem.impactStats[0].label}: {activeItem.impactStats[0].value}
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-xs font-medium text-slate-500">
                  {activeItem.impactStats[1].label}: {activeItem.impactStats[1].value}
                </span>
              </div>

              <button
                onClick={() => setSelectedNews(activeItem)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-bold text-white shadow-xs transition"
              >
                <span>Read Story</span>
                <span>↗</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Vertical Scrolling News Stream ("ud yata" news list with popup triggers) */}
        <div
          ref={tickerContainerRef}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="lg:col-span-7 flex flex-col gap-3 rounded-3xl border border-slate-200/90 bg-slate-100/60 p-4 sm:p-5 relative overflow-hidden"
        >
          <div className="flex items-center justify-between px-1 pb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <span>📰</span>
              <span>Vertical Bulletin Stream ({currentIndex + 1} of {SRI_LANKA_DISASTER_NEWS.length})</span>
            </span>
            <span className="text-[11px] font-semibold text-rose-600 animate-pulse">
              ● Click any item to popup full report
            </span>
          </div>

          <div className="space-y-3">
            {SRI_LANKA_DISASTER_NEWS.map((news, idx) => {
              const isActive = idx === currentIndex;
              return (
                <div
                  key={news.id}
                  onClick={() => {
                    setCurrentIndex(idx);
                    setSelectedNews(news);
                  }}
                  className={`group relative flex cursor-pointer items-start gap-4 rounded-2xl p-4 transition-all duration-300 border ${
                    isActive
                      ? "bg-white border-rose-300 shadow-md ring-2 ring-rose-500/10 scale-[1.01]"
                      : "bg-white/80 border-slate-200/80 hover:bg-white hover:border-slate-300 hover:shadow-xs"
                  }`}
                >
                  {/* Left Thumbnail with Year Badge */}
                  <div className="relative h-18 w-20 sm:h-20 sm:w-24 flex-shrink-0 rounded-xl overflow-hidden bg-slate-200 shadow-xs">
                    <Image
                      src={news.image}
                      alt={news.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-black text-white">
                      {news.year}
                    </div>
                  </div>

                  {/* Middle Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase border ${news.categoryColor}`}>
                        {news.category}
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {news.date}
                      </span>
                    </div>

                    <h4 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-rose-600 transition-colors line-clamp-1">
                      {news.title}
                    </h4>

                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                      {news.sinhalaTitle} · {news.location}
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-slate-600 font-medium truncate max-w-[80%]">
                        Impact: <strong className="text-rose-600 font-bold">{news.impactStats[0].value} {news.impactStats[0].label}</strong>
                      </span>
                      <span className="text-rose-600 font-bold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                        <span>Details</span>
                        <span>→</span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ========================================================
          INTERACTIVE NEWS POPUP MODAL ("news popup wen vidiyt")
          ======================================================== */}
      {selectedNews && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setSelectedNews(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200"
          >
            {/* Modal Image Header */}
            <div className="relative h-60 sm:h-72 w-full bg-slate-900">
              <Image
                src={selectedNews.image}
                alt={selectedNews.title}
                fill
                className="object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>

              {/* Close Button (X) */}
              <button
                onClick={() => setSelectedNews(null)}
                className="absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-black/60 hover:bg-black/80 text-white transition shadow-lg"
                title="Close popup (Esc)"
                aria-label="Close modal"
              >
                ✕
              </button>

              {/* Overlay Tags & Headline */}
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-black uppercase tracking-wider border ${selectedNews.categoryColor}`}>
                    {selectedNews.year} · {selectedNews.category}
                  </span>
                  <span className="rounded-full bg-rose-600/90 text-white px-3 py-1 text-xs font-bold uppercase tracking-wider">
                    {selectedNews.severity}
                  </span>
                </div>
                <h3 className="text-xl sm:text-3xl font-black leading-tight text-white">
                  {selectedNews.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 font-medium">
                  {selectedNews.sinhalaTitle}
                </p>
              </div>
            </div>

            {/* Modal Body Content */}
            <div className="p-6 sm:p-8 space-y-6">
              {/* Incident Metadata Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 py-3 px-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold uppercase">Date: </span>
                  <strong className="text-slate-800">{selectedNews.date}</strong>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold uppercase">Location: </span>
                  <strong className="text-slate-800">{selectedNews.location}</strong>
                </div>
              </div>

              {/* Impact Metrics Grid */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-rose-600 mb-3">
                  Documented Humanitarian Impact
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {selectedNews.impactStats.map((stat, i) => (
                    <div key={i} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                      <div className="text-lg sm:text-xl font-black text-rose-600 tabular-nums">
                        {stat.value}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Comprehensive Narrative Briefing */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                  Incident Narrative & Emergency Timeline
                </h4>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  {selectedNews.fullStory}
                </p>
              </div>

              {/* Mobilized Agencies */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                  Emergency First Response Mobilized
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedNews.agencies.map((agency, i) => (
                    <span
                      key={i}
                      className="rounded-xl bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 flex items-center gap-1.5"
                    >
                      <span>🛡️</span>
                      <span>{agency}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* System Resilience / Lessons Learned */}
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4">
                <div className="flex items-start gap-3">
                  <span className="text-xl">💡</span>
                  <div>
                    <h5 className="text-xs font-black uppercase tracking-wider text-amber-900">
                      Why SL-DMS Was Built (System Lesson)
                    </h5>
                    <p className="mt-1 text-xs sm:text-sm text-amber-900 leading-relaxed font-medium">
                      {selectedNews.keyLesson}
                    </p>
                  </div>
                </div>
              </div>

              {/* Modal Footer Controls */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const prevIdx = (SRI_LANKA_DISASTER_NEWS.findIndex((n) => n.id === selectedNews.id) - 1 + SRI_LANKA_DISASTER_NEWS.length) % SRI_LANKA_DISASTER_NEWS.length;
                      setSelectedNews(SRI_LANKA_DISASTER_NEWS[prevIdx]);
                    }}
                    className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition"
                  >
                    ← Previous Story
                  </button>
                  <button
                    onClick={() => {
                      const nextIdx = (SRI_LANKA_DISASTER_NEWS.findIndex((n) => n.id === selectedNews.id) + 1) % SRI_LANKA_DISASTER_NEWS.length;
                      setSelectedNews(SRI_LANKA_DISASTER_NEWS[nextIdx]);
                    }}
                    className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition"
                  >
                    Next Story →
                  </button>
                </div>

                <button
                  onClick={() => setSelectedNews(null)}
                  className="rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2 text-xs font-bold text-white shadow-xs transition"
                >
                  Close Bulletin
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

