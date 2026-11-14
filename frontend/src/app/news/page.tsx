"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import PublicNav from "@/components/public-nav";
import PublicFooter from "@/components/public-footer";

export interface DisasterArticle {
  id: string;
  year: string;
  date: string;
  isRecent: boolean;
  category: "Floods" | "Landslides" | "Tsunami" | "Emergency" | "Weather" | "Marine";
  badgeText: string;
  badgeStyle: string;
  severity: "Level 5 Catastrophe" | "Urgent Amber Alert" | "Severe Inundation" | "National Milestone" | "Advisory Warning";
  title: string;
  sinhalaTitle: string;
  leadExcerpt: string;
  location: string;
  province: "Western" | "Central" | "Southern" | "Sabaragamuwa" | "Eastern" | "Northern" | "Islandwide";
  fullStory: string;
  image: string;
  impactStats: { label: string; value: string }[];
  agencies: string[];
  keyLesson: string;
  readTime: string;
}

// ── Curated Real-World Sri Lanka Disaster Highlights ──
const ALL_NEWS_DATABASE: DisasterArticle[] = [
  {
    id: "monsoon-2026-active",
    year: "2026",
    date: "Active Dispatch · 2026",
    isRecent: true,
    category: "Weather",
    badgeText: "ACTIVE ALERT · 2026",
    badgeStyle: "bg-rose-50 text-rose-700 border-rose-200",
    severity: "Urgent Amber Alert",
    title: "2026 Pre-Monsoon Emergency Alert: 25 District Response Fleets Mobilized",
    sinhalaTitle: "2026 නිරිතදිග මෝසම් ආපදා පූර්ව සූදානම: දිස්ත්‍රික් 25 ම ත්‍රිවිධ හමුදා මුදාගැනීමේ කණ්ඩායම් සීරුවෙන්",
    leadExcerpt:
      "The National Disaster Management Council placed all 25 District Secretariats on operational standby. 45 Sri Lanka Navy rescue dinghies pre-positioned in Ratnapura, Kalutara, and Galle, backed by 18 central relief warehouses stocked with emergency rations.",
    location: "Sabaragamuwa, Western, Southern & Central Provinces",
    province: "Islandwide",
    fullStory:
      "With active monsoon convergence bands approaching Sri Lanka's western coastal shelf, the National Disaster Management Council placed all 25 District Secretariats on Level 2 operational standby. Sri Lanka Navy deployment teams have pre-positioned 45 motorized rescue boats in flood-prone Ratnapura, Kalutara, and Galle basins. Strategic relief warehouses have stockpiled 50,000 emergency food packs, while 1990 Suwa Seriya has placed auxiliary trauma vehicles on call 24/7 to guarantee rapid evacuation.",
    image: "/images/sl-flood-monitoring.jpg",
    impactStats: [
      { label: "Districts on Standby", value: "25 Districts" },
      { label: "Pre-positioned Boats", value: "45 Rescue Dinghies" },
      { label: "Food Rations Staged", value: "50,000 Packs" },
      { label: "Response Latency", value: "< 10 Minutes" },
    ],
    agencies: ["DMC Command (117)", "Tri-Forces Joint SAR", "Sri Lanka Red Cross", "Suwa Seriya 1990"],
    keyLesson:
      "Pre-emptive deployment of logistics and automated digital relief verification cuts emergency response lag from hours to minutes.",
    readTime: "3 min read",
  },
  {
    id: "gampaha-colombo-floods-2024",
    year: "2024",
    date: "May – June 2024",
    isRecent: true,
    category: "Floods",
    badgeText: "MAJOR INUNDATION · 2024",
    badgeStyle: "bg-blue-50 text-blue-700 border-blue-200",
    severity: "Severe Inundation",
    title: "May–June 2024 Inundation: Gampaha, Colombo & Kalutara",
    sinhalaTitle: "2024 මැයි-ජුනි මහා ගංවතුර: ගම්පහ, කොළඹ හා කළුතර 240,000 කට අධික ජනතාවක් ආපදාවට",
    leadExcerpt:
      "Torrential cloudburst rainfall exceeding 400mm caused the Kelani and Attanagalu Oya basins to spill over. Over 240,000 citizens in Ja-Ela, Kelaniya, Biyagama, and Kaduwela were cut off, triggering 120 Navy dinghy rescue sorties.",
    location: "Gampaha (Ja-Ela, Wattala), Colombo (Kaduwela, Kolonnawa), Kalutara",
    province: "Western",
    fullStory:
      "In late May and early June 2024, an intense localized monsoon trough unleashed catastrophic rainfall exceeding 400mm within 36 hours. Over 240,000 citizens were displaced or marooned as river gauge levels at Hanwella and Glencorse surpassed critical thresholds. Sri Lanka Navy deployed 30 rescue boat squads, while Air Force helicopters conducted reconnaissance over Colombo expressways. Over 110 temporary welfare relief centers were activated across schools and temples with hot meals distributed via community disaster committees.",
    image: "/images/hero.jpg",
    impactStats: [
      { label: "Citizens Impacted", value: "240,000+" },
      { label: "Displaced to Shelters", value: "32,000+" },
      { label: "Navy Rescue Sorties", value: "120+ Missions" },
      { label: "Welfare Centers", value: "110 Active Hubs" },
    ],
    agencies: ["Sri Lanka Navy", "Disaster Management Centre", "Police 119", "District Secretariats"],
    keyLesson:
      "Real-time GPS shelter occupancy mapping prevented overcrowding in urban evacuation centers and routed supplies directly to high-need pockets.",
    readTime: "4 min read",
  },
  {
    id: "central-hills-2024",
    year: "2024",
    date: "October – November 2024",
    isRecent: true,
    category: "Landslides",
    badgeText: "SLOPE WARNING · 2024",
    badgeStyle: "bg-amber-50 text-amber-800 border-amber-200",
    severity: "Urgent Amber Alert",
    title: "Central Highlands Cloudburst & Upcountry Highway Landslides",
    sinhalaTitle: "2024 අගභාගයේ මධ්‍යම කඳුකරයේ නායයෑම් සහ උඩරට දුම්රිය/මාර්ග අවහිරතා",
    leadExcerpt:
      "Heavy cloudbursts dumped rain along mountain slopes, triggering debris flows on Ella-Wellawaya, Kandy-Mahiyanganaya, and Hatton corridors. NBRO issued Level 2 Amber warnings and deployed aerial drones.",
    location: "Ella, Badulla, Nuwara Eliya, Kandy & Ratnapura",
    province: "Central",
    fullStory:
      "In October and November 2024, intense precipitation over the central hills destabilized multiple saturated tea estate slopes. Earthslips and falling boulders blocked the Ella-Wellawaya highway and severed the Upcountry Main Railway Line between Nanu Oya and Badulla. NBRO geotechnical scientists deployed aerial drones to inspect ridge fissures, while Sri Lanka Army engineering regiments cleared thousands of tons of debris, safely evacuating 65 vulnerable estate line-room communities into community halls.",
    image: "/images/sl-hill-country-disaster.jpg",
    impactStats: [
      { label: "Mountain Roads Cleared", value: "14 Corridors" },
      { label: "Estate Families Safe", value: "4,200+" },
      { label: "Rain Gauges Online", value: "85 Stations" },
      { label: "Evacuation Centres", value: "62 Shelters" },
    ],
    agencies: ["NBRO Landslide Safety", "Sri Lanka Army 112 Brigade", "Suwa Seriya 1990", "Sri Lanka Railways"],
    keyLesson:
      "Automated rain gauge thresholds enabled pre-emptive dawn evacuations before hill slopes sheared, preventing loss of life.",
    readTime: "3 min read",
  },
  {
    id: "bay-of-bengal-2024",
    year: "2024",
    date: "November 2024",
    isRecent: true,
    category: "Weather",
    badgeText: "GALE ADVISORY · 2024",
    badgeStyle: "bg-sky-50 text-sky-800 border-sky-200",
    severity: "Advisory Warning",
    title: "Deep Depression in the Bay of Bengal & Coastal Gale Warning",
    sinhalaTitle: "2024 නොවැම්බර් බෙංගාල බොක්කේ ගැඹුරු පීඩන අවපාතය සහ වෙරළබඩ සුළි සුළං අනතුරු ඇඟවීම",
    leadExcerpt:
      "Deep atmospheric depression generated wind speeds exceeding 75 km/h and high coastal swells. Department of Meteorology and Coast Guard safely escorted 45 offshore multi-day fishing trawlers into harbor berths.",
    location: "Northern, Eastern & North Western Coasts (Trincomalee, Jaffna)",
    province: "Eastern",
    fullStory:
      "A deep atmospheric depression in the southwest Bay of Bengal rapidly intensified off the east coast of Sri Lanka in late November 2024. Squally winds reaching 75 km/h and high sea swells endangered offshore fishing fleets. The Sri Lanka Coast Guard and Navy activated naval patrol vessels from Trincomalee and Kankesanthurai, guiding 45 multi-day trawlers safely into harbor berths, while coastal flood defenses were pre-positioned along vulnerable estuaries.",
    image: "/images/hero.jpg",
    impactStats: [
      { label: "Gale Wind Speeds", value: "75+ km/h" },
      { label: "Boats Escorted Home", value: "45 Trawlers" },
      { label: "Marine Zones Warned", value: "6 Sectors" },
      { label: "Casualties at Sea", value: "0 Lives Lost" },
    ],
    agencies: ["Department of Meteorology", "Sri Lanka Coast Guard", "Sri Lanka Navy", "Fisheries Dept"],
    keyLesson:
      "Direct satellite VHF broadcasts to fishing vessels at sea guaranteed zero maritime fatalities during severe offshore gale conditions.",
    readTime: "3 min read",
  },
  {
    id: "river-telemetry-2024",
    year: "2024",
    date: "October 2024",
    isRecent: true,
    category: "Weather",
    badgeText: "TECHNOLOGY · 2024",
    badgeStyle: "bg-emerald-50 text-emerald-800 border-emerald-200",
    severity: "Advisory Warning",
    title: "Automated Solar-Powered Ultrasonic River Stage Sensor Grid Active",
    sinhalaTitle: "ස්වයංක්‍රීය සූර්ය බලගැන්වුණු අතිධ්වනි ගංගා ජල මට්ටම් මිනුම් ජාලය ක්‍රියාත්මකයි",
    leadExcerpt:
      "Irrigation Department and DMC deploy automated telemetry sensors at Hanwella, Nagalagam Street, Baddegama, and Dunamale streaming live hydrological levels directly into SL-DMS every 5 minutes.",
    location: "Kelani, Kalu, Gin, Nilwala & Attanagalu Oya Basins",
    province: "Islandwide",
    fullStory:
      "To eliminate manual stick gauge readings in heavy torrential darkness, the Department of Irrigation deployed automated solar-powered ultrasonic river stage sensors at critical chokepoints including Nagalagam Street, Hanwella, Baddegama, and Holombuwa. Data streams directly to the SL-DMS server every 5 minutes, allowing early warning predictive models to forecast flood arrival times and alert downstream municipal councils 6 hours before inundation.",
    image: "/images/sl-dms-logo.jpg",
    impactStats: [
      { label: "Active Sensor Stations", value: "42 Telemetry Hubs" },
      { label: "Telemetry Interval", value: "Every 5 Minutes" },
      { label: "Advance Warning Lead", value: "Up to 6 Hours" },
      { label: "River Basins Covered", value: "7 Major Basins" },
    ],
    agencies: ["Department of Irrigation", "Disaster Management Centre (DMC)", "Met Department", "SL-DMS Network"],
    keyLesson:
      "Sensor automation bridges the gap between raw hydrological science and immediate community-level evacuation action.",
    readTime: "3 min read",
  },
  {
    id: "suwaseriya-dispatch",
    year: "2024 - 2026",
    date: "Ongoing Lifeline Service",
    isRecent: true,
    category: "Emergency",
    badgeText: "LIFELINE SERVICE",
    badgeStyle: "bg-emerald-50 text-emerald-800 border-emerald-200",
    severity: "National Milestone",
    title: "1990 Suwa Seriya: 1.85 Million Free Pre-Hospital Emergency Rescues",
    sinhalaTitle: "1990 සුවසැරිය: දිවයින පුරා නොමිලේ හදිසි ගිලන්රථ මෙහෙයුම් ලක්ෂ 18.5 ක් සම්පූර්ණයි",
    leadExcerpt:
      "Operating 297 advanced ICU ambulances with an average arrival latency of 11.4 minutes across all 25 districts. Completely free pre-hospital care, automated GPS dispatch, and emergency hospital handoff.",
    location: "All 25 Districts Islandwide",
    province: "Islandwide",
    fullStory:
      "Operating a fleet of 297+ high-dependency ambulances equipped with automated defibrillators, oxygen telemetry, and certified Emergency Medical Technicians (EMTs), 1990 responds to medical crises within an islandwide average of 11.4 minutes. During monsoonal floods and landslides, 1990 ambulances station near high-water marks and coordinate directly with Navy boats to transport critical patients, dialysis victims, and pregnant mothers to safety.",
    image: "/images/sl-1990-suwaseriya.jpg",
    impactStats: [
      { label: "Emergency Missions", value: "1,850,000+" },
      { label: "Arrival Time Average", value: "11.4 Minutes" },
      { label: "Active Ambulances", value: "297 Units" },
      { label: "Cost to Citizens", value: "100% Free" },
    ],
    agencies: ["1990 Suwa Seriya Ambulance", "Ministry of Health", "Sri Lanka Police 119", "District General Hospitals"],
    keyLesson:
      "Standardized national emergency medical dispatch, proving that technology, rapid triage, and public sector dedication save thousands of lives daily.",
    readTime: "4 min read",
  },
  {
    id: "tsunami-2004",
    year: "2004",
    date: "December 26, 2004",
    isRecent: false,
    category: "Tsunami",
    badgeText: "HISTORIC ARCHIVE",
    badgeStyle: "bg-slate-100 text-slate-700 border-slate-200",
    severity: "Level 5 Catastrophe",
    title: "The Great 2004 Boxing Day Indian Ocean Tsunami",
    sinhalaTitle: "2004 මහා සුනාමි ඛේදවාචකය සහ ජාතික ආපදා කළමනාකරණ පද්ධතියේ උපත",
    leadExcerpt:
      "A 9.1 magnitude mega-thrust undersea earthquake off Sumatra triggered catastrophic 10-meter tsunami waves crashing into two-thirds of Sri Lanka's coastline within two hours, claiming over 35,000 lives.",
    location: "Coastal Belt (Galle, Matara, Hambantota, Ampara, Batticaloa, Jaffna)",
    province: "Southern",
    fullStory:
      "On Boxing Day morning in 2004, the coastal belt of Sri Lanka suffered the deadliest natural catastrophe in modern history. Towering waves pulverized towns, bridges, and infrastructure from Jaffna in the north, along the entire eastern seaboard, and around Galle, Peraliya, and Kalutara. Over 35,000 lives were lost, including passengers on the Samudra Devi coastal train at Peraliya. In response, Parliament enacted the Sri Lanka Disaster Management Act No. 13 of 2005, giving birth to the Disaster Management Centre (DMC) and the National Disaster Early Warning System.",
    image: "/images/sl-tsunami-recovery.jpg",
    impactStats: [
      { label: "Fatalities Recorded", value: "35,322+" },
      { label: "Coastal Evacuees", value: "500,000+" },
      { label: "Siren Towers Built", value: "75 Towers" },
      { label: "Districts Protected", value: "14 Coastal Districts" },
    ],
    agencies: ["Disaster Management Centre (DMC)", "Sri Lanka Red Cross", "Sri Lanka Navy & Army", "Police 119"],
    keyLesson:
      "Tsunami telemetry and coastal siren sirens must be coupled with instant public broadcast and verified shelter mapping.",
    readTime: "5 min read",
  },
  {
    id: "aranayake-2016",
    year: "2016",
    date: "May 17, 2016",
    isRecent: false,
    category: "Landslides",
    badgeText: "HISTORIC ARCHIVE",
    badgeStyle: "bg-slate-100 text-slate-700 border-slate-200",
    severity: "Level 5 Catastrophe",
    title: "Aranayake Samasara Hill Landslide Incident",
    sinhalaTitle: "අරණායක සාමසර කන්ද මහා නායයෑම සහ ස්වයංක්‍රීය අනතුරු ඇඟවීමේ ක්‍රමවේදය",
    leadExcerpt:
      "Torrential rains from Cyclone Roanu destabilized the geological ridge above Aranayake. In three deafening debris flows, the settlements of Siripura, Pallebage, and Elagipitiya were engulfed under 30 feet of mud.",
    location: "Aranayake, Kegalle District",
    province: "Sabaragamuwa",
    fullStory:
      "Torrential rains from Cyclone Roanu destabilized the geological ridge above Aranayake. In three deafening waves of mud, boulders, and debris, the settlements of Siripura, Pallebage, and Elagipitiya were engulfed within minutes. Sri Lanka Army Special Forces, rescue dog units, and Sri Lanka Red Cross volunteers conducted round-the-clock rescue amidst ongoing secondary slip risks. This incident accelerated NBRO's nationwide automated rain gauge network and early evacuation warning sirens.",
    image: "/images/sl-landslide-rescue.jpg",
    impactStats: [
      { label: "Lives Lost & Missing", value: "127+" },
      { label: "Families Rescued", value: "1,700+" },
      { label: "Rain Gauges Online", value: "120 Stations" },
      { label: "Slope Monitoring", value: "Active 24/7" },
    ],
    agencies: ["NBRO Landslide Unit", "Sri Lanka Army Commandos", "Sri Lanka Red Cross Society", "Suwa Seriya 1990"],
    keyLesson:
      "Pioneered automated slope hazard thresholds and community-level rain gauge SMS warning alerts in mountainous high-risk terrains.",
    readTime: "4 min read",
  },
  {
    id: "kelani-floods-2016",
    year: "2016 - 2017",
    date: "May 2016 & May 2017",
    isRecent: false,
    category: "Floods",
    badgeText: "HISTORIC ARCHIVE",
    badgeStyle: "bg-slate-100 text-slate-700 border-slate-200",
    severity: "Severe Inundation",
    title: "Kelani River Basin & Southern Mega Monsoon Inundations",
    sinhalaTitle: "කැලණි ගංගා ද්‍රෝණිය සහ දකුණු පළාත් මහා ගංවතුර උවදුර",
    leadExcerpt:
      "Record monsoon cloudbursts caused the Kelani and Kalu rivers to crest over major danger levels, submerging urban settlements under 9 feet of floodwaters for over eight consecutive days.",
    location: "Colombo (Kolonnawa, Kaduwela, Wellampitiya), Gampaha & Kalutara",
    province: "Western",
    fullStory:
      "Severe cyclonic depressions triggered massive downpours exceeding 400mm across western river basins. Areas including Wellampitiya, Sedawatta, and Biyagama remained inundated for over eight consecutive days, shutting down critical water pumping stations and electric substations. Sri Lanka Navy flood boat units and Air Force Bell 412 helicopters performed rooftop air-winches, while community shelters distributed cooked rations to over 200,000 displaced families.",
    image: "/images/sl-flood-monitoring.jpg",
    impactStats: [
      { label: "Citizens Affected", value: "650,000+" },
      { label: "Displaced to Shelters", value: "230,000+" },
      { label: "Water Level Peak", value: "9.2 Feet" },
      { label: "Hotline Calls/Day", value: "35,000+" },
    ],
    agencies: ["Sri Lanka Navy Flood Units", "Disaster Management Centre (DMC)", "Department of Irrigation", "Police 119"],
    keyLesson:
      "Emphasized the critical need for an automated digital crisis dashboard to pinpoint trapped citizens on digital GPS maps without phone network congestion.",
    readTime: "4 min read",
  },
  {
    id: "xpress-pearl-2021",
    year: "2021",
    date: "May 20 – June 2021",
    isRecent: false,
    category: "Marine",
    badgeText: "HISTORIC ARCHIVE",
    badgeStyle: "bg-slate-100 text-slate-700 border-slate-200",
    severity: "Level 5 Catastrophe",
    title: "MV X-Press Pearl Chemical Maritime Fire & Containment",
    sinhalaTitle: "එක්ස්ප්‍රස් පර්ල් නෞකා රසායනික ගින්න සහ සමුද්‍රීය ව්‍යසනය",
    leadExcerpt:
      "1,486 cargo containers carrying nitric acid and microplastic nurdles ignited 9.5 nautical miles off Colombo. 12 days of continuous naval firefighting and beach containment.",
    location: "Western Coastal Shelf (Negombo to Panadura)",
    province: "Western",
    fullStory:
      "The Singapore-flagged vessel MV X-Press Pearl suffered a catastrophic chemical fire 9.5 nautical miles off Colombo Harbor. Sri Lanka Navy patrol vessels, Air Force Bell 412 helicopters dropping dry chemical powder, and Indian Coast Guard tugboats battled flames for 12 days. Billions of microplastic nurdles and burnt chemical residues washed ashore across 80km of beaches. The crisis led to strict hazardous maritime protocols and advanced shoreline containment booms.",
    image: "/images/hero.jpg",
    impactStats: [
      { label: "Chemical Containers", value: "1,486 Units" },
      { label: "Coastline Scrubbed", value: "80 Kilometers" },
      { label: "Fisher Families Aided", value: "16,000+" },
      { label: "Naval Patrol Hours", value: "650+ Hours" },
    ],
    agencies: ["Sri Lanka Navy", "Sri Lanka Coast Guard", "MEPA", "Sri Lanka Air Force"],
    keyLesson:
      "Prompted the establishment of rapid marine chemical fire response squads and automated satellite drift trajectory tracking in Sri Lankan waters.",
    readTime: "4 min read",
  },
];

export default function NewsPage() {
  const [selectedNews, setSelectedNews] = useState<DisasterArticle | null>(null);
  const [timeFilter, setTimeFilter] = useState<"recent" | "all" | "historic">("recent"); // Default to recent
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedProvince, setSelectedProvince] = useState<string>("All");
  const [isVerticalPaused, setIsVerticalPaused] = useState(false);
  const [activeVerticalIndex, setActiveVerticalIndex] = useState(0);

  // Auto-scroll the Vertical Ticker smoothly every 4 seconds
  useEffect(() => {
    if (isVerticalPaused || selectedNews !== null) return;
    const timer = setInterval(() => {
      setActiveVerticalIndex((prev) => (prev + 1) % ALL_NEWS_DATABASE.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [isVerticalPaused, selectedNews]);

  // Keyboard navigation for popup modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedNews) return;
      if (e.key === "Escape") {
        setSelectedNews(null);
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        const nextIdx = (ALL_NEWS_DATABASE.findIndex((n) => n.id === selectedNews.id) + 1) % ALL_NEWS_DATABASE.length;
        setSelectedNews(ALL_NEWS_DATABASE[nextIdx]);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        const prevIdx = (ALL_NEWS_DATABASE.findIndex((n) => n.id === selectedNews.id) - 1 + ALL_NEWS_DATABASE.length) % ALL_NEWS_DATABASE.length;
        setSelectedNews(ALL_NEWS_DATABASE[prevIdx]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedNews]);

  // Filtered articles
  const filteredArticles = useMemo(() => {
    return ALL_NEWS_DATABASE.filter((article) => {
      if (timeFilter === "recent" && !article.isRecent) return false;
      if (timeFilter === "historic" && article.isRecent) return false;

      const matchesSearch =
        searchQuery === "" ||
        article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.sinhalaTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.year.includes(searchQuery);

      const matchesCategory =
        selectedCategory === "All" || article.category === selectedCategory;

      const matchesProvince =
        selectedProvince === "All" ||
        article.province === selectedProvince ||
        article.province === "Islandwide";

      return matchesSearch && matchesCategory && matchesProvince;
    });
  }, [timeFilter, searchQuery, selectedCategory, selectedProvince]);

  // Featured Lead Story (First recent highlight)
  const leadStory = ALL_NEWS_DATABASE[0];

  return (
    <main className="min-h-screen bg-[#f6f7fb] text-slate-900 selection:bg-rose-500 selection:text-white font-sans antialiased">
      <PublicNav activePage="news" />

      {/* ── 1. Top Executive Marquee Alert Bar ── */}
      <div className="bg-white border-b border-slate-200/90 py-2.5 px-4 shadow-2xs">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-600"></span>
            </span>
            <span className="font-extrabold uppercase tracking-wider text-[11px] text-rose-700">
              National Emergency Situation Wire
            </span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="hidden md:inline text-slate-600 font-medium truncate max-w-xl">
              2026 Pre-Monsoon Fleets Deployed · Automated River Gauge Telemetry Active · NBRO Landslide Alert Sabaragamuwa
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold text-slate-700">
            <a href="tel:119" className="text-rose-600 hover:underline">Police: 119</a>
            <span className="text-slate-300">|</span>
            <a href="tel:1990" className="text-emerald-600 hover:underline">Suwa Seriya: 1990</a>
            <span className="text-slate-300">|</span>
            <a href="tel:117" className="text-amber-600 hover:underline">DMC: 117</a>
          </div>
        </div>
      </div>

      {/* ── 2. Refined Page Title Header (Clean Professional Theme) ── */}
      <section className="bg-white border-b border-slate-200/80 py-8 px-4 sm:px-6">
        <div className="mx-auto max-w-7xl flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-600"></span>
              <span>Disaster Intelligence & Incident Wire</span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Sri Lanka Disaster Highlights & Newsroom
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 font-medium">
              ජාතික ආපදා පුවත්, කාලගුණ අනතුරු ඇඟවීම් සහ හදිසි මුදාගැනීම් මෙහෙයුම් පිළිබඳ සවිස්තරාත්මක නිල වාර්තාකරණය.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
              <span>25 Districts Monitored</span>
            </div>
            <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              <span>📡</span>
              <span>42 River Gauges Online</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. EXECUTIVE COMMAND-CENTER HERO (LEAD STORY + VERTICAL LIVE WIRE) ── */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column (7 Cols): Lead Breaking Crisis Story */}
          <div
            onClick={() => setSelectedNews(leadStory)}
            className="lg:col-span-7 group relative rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer flex flex-col justify-between"
          >
            {/* Lead Image with Cinematic Aspect */}
            <div className="relative h-64 sm:h-80 w-full bg-slate-900 overflow-hidden">
              <Image
                src={leadStory.image}
                alt={leadStory.title}
                fill
                priority
                className="object-cover transition-transform duration-700 group-hover:scale-105 opacity-95"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"></div>

              <div className="absolute top-4 left-4 flex items-center gap-2">
                <span className="rounded-full bg-rose-600 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-xs">
                  {leadStory.badgeText}
                </span>
                <span className="rounded-full bg-black/60 backdrop-blur-md px-2.5 py-0.5 text-xs font-semibold text-white border border-white/20">
                  ළඟම සිදුවීම ✓
                </span>
              </div>

              <div className="absolute bottom-4 left-5 right-5 text-white">
                <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider mb-1">
                  {leadStory.location}
                </div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold leading-tight text-white group-hover:text-amber-200 transition-colors">
                  {leadStory.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 font-medium mt-1 line-clamp-1">
                  {leadStory.sinhalaTitle}
                </p>
              </div>
            </div>

            {/* Lead Story Body */}
            <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between bg-white">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                {leadStory.leadExcerpt}
              </p>

              {/* Impact stats pill row */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-black text-rose-600">
                    ⚡ {leadStory.impactStats[0].label}: {leadStory.impactStats[0].value}
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="text-xs font-semibold text-slate-500">
                    {leadStory.impactStats[1].label}: {leadStory.impactStats[1].value}
                  </span>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedNews(leadStory);
                  }}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
                  style={{ backgroundColor: "#ff8c42" }}
                >
                  Read Full Dossier ↗
                </button>
              </div>
            </div>
          </div>

          {/* Right Column (5 Cols): Professional Vertical Live Stream ("ud yata" auto-ticker) */}
          <div
            onMouseEnter={() => setIsVerticalPaused(true)}
            onMouseLeave={() => setIsVerticalPaused(false)}
            className="lg:col-span-5 rounded-3xl border border-slate-200/90 bg-white p-5 flex flex-col justify-between shadow-sm"
          >
            <div>
              {/* Vertical Stream Header */}
              <div className="flex items-center justify-between pb-3.5 mb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse"></span>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    Live Wire Stream (උඩ-යට පුවත් සංග්‍රහය)
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setIsVerticalPaused(!isVerticalPaused)}
                    className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600 transition"
                  >
                    {isVerticalPaused ? "▶ Play" : "⏸ Pause"}
                  </button>
                  <button
                    onClick={() =>
                      setActiveVerticalIndex(
                        (prev) => (prev - 1 + ALL_NEWS_DATABASE.length) % ALL_NEWS_DATABASE.length
                      )
                    }
                    className="grid h-6 w-6 place-items-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[10px] font-bold transition"
                    title="Previous"
                  >
                    ▲
                  </button>
                  <button
                    onClick={() =>
                      setActiveVerticalIndex((prev) => (prev + 1) % ALL_NEWS_DATABASE.length)
                    }
                    className="grid h-6 w-6 place-items-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[10px] font-bold transition"
                    title="Next"
                  >
                    ▼
                  </button>
                </div>
              </div>

              {/* Vertical Scroll List */}
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {ALL_NEWS_DATABASE.slice(0, 6).map((item, idx) => {
                  const isActive = idx === activeVerticalIndex;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedNews(item)}
                      className={`group flex items-start gap-3 p-3 rounded-2xl border transition-all duration-200 cursor-pointer ${
                        isActive
                          ? "bg-rose-50/40 border-rose-200 shadow-xs"
                          : "bg-slate-50/60 border-slate-200/80 hover:bg-white hover:border-slate-300"
                      }`}
                    >
                      {/* Thumbnail */}
                      <div className="relative h-14 w-16 shrink-0 rounded-xl overflow-hidden bg-slate-200 shadow-2xs">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`rounded px-1.5 py-0.2 text-[9px] font-extrabold uppercase border ${item.badgeStyle}`}>
                            {item.category}
                          </span>
                          {item.isRecent && (
                            <span className="rounded bg-rose-100 text-rose-700 px-1 text-[9px] font-black">
                              ළඟම
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400 font-semibold">{item.date}</span>
                        </div>

                        <h4 className="text-xs font-bold text-slate-900 group-hover:text-rose-600 transition-colors truncate mt-1">
                          {item.title}
                        </h4>

                        <p className="text-[10px] text-slate-500 truncate mt-0.5">
                          {item.location}
                        </p>
                      </div>

                      <span className="text-[11px] font-extrabold text-rose-600 group-hover:translate-x-0.5 transition-transform shrink-0 pt-2">
                        →
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold">Auto-advancing feed · Click to open dossier</span>
              <span className="text-rose-600 font-bold">10 Bulletins</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. TIME SEGMENTED TABS (LATEST HIGHLIGHTS / ALL / ARCHIVES) ── */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider pl-1">
              Filter by Timeline:
            </span>
            <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl">
              <button
                onClick={() => setTimeFilter("recent")}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  timeFilter === "recent"
                    ? "bg-white text-rose-600 shadow-xs border border-rose-200 font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>⚡</span>
                <span>Latest Highlights (ළඟම සිදුවීම් 2024–2026)</span>
                <span className="rounded-full bg-rose-100 px-1.5 py-0.2 text-[10px] font-black text-rose-700">
                  {ALL_NEWS_DATABASE.filter((i) => i.isRecent).length}
                </span>
              </button>

              <button
                onClick={() => setTimeFilter("all")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  timeFilter === "all"
                    ? "bg-white text-slate-900 shadow-xs border border-slate-200 font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All Records (සියල්ල - {ALL_NEWS_DATABASE.length})
              </button>

              <button
                onClick={() => setTimeFilter("historic")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  timeFilter === "historic"
                    ? "bg-white text-slate-900 shadow-xs border border-slate-200 font-extrabold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                🏛️ Historic Archives (සුනාමි ආදී ඓතිහාසික)
              </button>
            </div>
          </div>

          <div className="text-xs text-slate-500 font-semibold pr-2">
            {timeFilter === "recent" && "පෙන්වන්නේ ලංකාවේ ළඟම සිදුවූ ප්‍රධාන ආපදා සහ සහන මෙහෙයුම් වේ."}
            {timeFilter === "all" && "ලංකාවේ සියලුම ඓතිහාසික සහ නවතම ආපදා පුවත් සංග්‍රහය."}
            {timeFilter === "historic" && "2004 සුනාමි, 2016 අරණායක, එක්ස්ප්‍රස් පර්ල් ඓතිහාසික සිදුවීම්."}
          </div>
        </div>
      </section>

      {/* ── 5. PROFESSIONAL SEARCH & CATEGORY SELECTOR ── */}
      <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3.5">
            {/* Search Input */}
            <div className="relative flex-1">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                🔍
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search news releases by keyword, year, or district (e.g. 2024, Kelani, Gampaha, Landslide)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#ff8c42]/20"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Province Filter Dropdown */}
            <div className="flex items-center gap-2 shrink-0">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Province:</label>
              <select
                value={selectedProvince}
                onChange={(e) => setSelectedProvince(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 focus:border-[#ff8c42] focus:outline-hidden"
              >
                <option value="All">All Provinces (දිවයින පුරා)</option>
                <option value="Western">Western Province (බස්නාහිර)</option>
                <option value="Central">Central Province (මධ්‍යම)</option>
                <option value="Southern">Southern Province (දකුණ)</option>
                <option value="Sabaragamuwa">Sabaragamuwa (සබරගමුව)</option>
                <option value="Eastern">Eastern Province (නැගෙනහිර)</option>
                <option value="Northern">Northern Province (උතුර)</option>
              </select>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {["All", "Floods", "Landslides", "Tsunami", "Emergency", "Weather", "Marine"].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? "text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                  style={{ backgroundColor: active ? "#ff8c42" : undefined }}
                >
                  {cat === "All" ? "All Categories" : cat}
                </button>
              );
            })}
            <span className="ml-auto text-xs font-semibold text-slate-400 shrink-0">
              Showing {filteredArticles.length} matching records
            </span>
          </div>
        </div>
      </section>

      {/* ── 6. EXECUTIVE EDITORIAL DOSSIERS GRID ── */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="border-b border-slate-200 pb-3 mb-6 flex items-end justify-between">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600">
              {timeFilter === "recent" ? "Recent Highlights (2024–2026)" : "Verified Incident Reports"}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
              {timeFilter === "recent"
                ? "Recent Highlights: Priority Disaster Wire"
                : "National Disaster Dossiers & Intelligence Archive"}
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-bold hidden sm:inline">
            Official Public Records
          </span>
        </div>

        {filteredArticles.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-slate-200">
            <span className="text-4xl">🔎</span>
            <h3 className="text-lg font-bold text-slate-800 mt-2">No Incident Reports Found</h3>
            <p className="text-xs text-slate-500 mt-1">Try resetting your search query or province filter.</p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
                setSelectedProvince("All");
                setTimeFilter("recent");
              }}
              className="mt-4 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
              style={{ backgroundColor: "#ff8c42" }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredArticles.map((article) => (
              <article
                key={article.id}
                onClick={() => setSelectedNews(article)}
                className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-rose-300 cursor-pointer"
              >
                <div>
                  {/* Card Thumbnail */}
                  <div className="relative h-48 w-full rounded-2xl overflow-hidden bg-slate-100 shadow-inner">
                    <Image
                      src={article.image}
                      alt={article.title}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${article.badgeStyle}`}>
                        {article.category}
                      </span>
                      <span className="rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white">
                        {article.year}
                      </span>
                      {article.isRecent && (
                        <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white shadow-xs">
                          ළඟම ✓
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-2 left-3 right-3 text-white">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        {article.location}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold mb-1">
                      <span className="text-rose-600 font-bold">{article.date}</span>
                      <span className="text-slate-400 font-medium">{article.readTime}</span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 group-hover:text-rose-600 transition-colors line-clamp-2 leading-snug">
                      {article.title}
                    </h3>

                    <p className="text-xs font-semibold text-slate-500 mt-1 line-clamp-1">
                      {article.sinhalaTitle}
                    </p>

                    <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {article.leadExcerpt}
                    </p>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 truncate max-w-[65%]">
                    ⚡ {article.impactStats[0].label}: <strong className="text-rose-600">{article.impactStats[0].value}</strong>
                  </span>

                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-600 group-hover:translate-x-0.5 transition-transform">
                    <span>Details</span>
                    <span>→</span>
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ── 7. EMERGENCY CITIZEN ASSISTANCE QUICK DIAL ── */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="text-center md:text-left">
            <span
              className="rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider"
              style={{ backgroundColor: "rgba(255,140,66,0.12)", color: "#ff8c42" }}
            >
              Emergency Command Dispatch
            </span>
            <h3 className="mt-2 text-xl sm:text-2xl font-black text-slate-900">
              Need Immediate Rescue, Evacuation, or Medical Care?
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Direct connection to 119 Police, 1990 Suwa Seriya Ambulances, and DMC 117.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0 justify-center">
            <a
              href="tel:119"
              className="rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition"
            >
              🚨 Police: 119
            </a>
            <a
              href="tel:1990"
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition"
            >
              🚑 1990 Suwa Seriya
            </a>
            <a
              href="tel:117"
              className="rounded-xl bg-amber-600 hover:bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition"
            >
              📞 DMC: 117
            </a>
            <Link
              href="/inquiries"
              className="rounded-xl px-4 py-2.5 text-xs font-extrabold text-white shadow-md transition"
              style={{ backgroundColor: "#ff8c42" }}
            >
              🆘 Online Request
            </Link>
          </div>
        </div>
      </section>

      {/* ── 8. EXECUTIVE INCIDENT POPUP MODAL ("news popup wen vidiyt") ── */}
      {selectedNews && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setSelectedNews(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200"
          >
            {/* Modal Image Header */}
            <div className="relative h-64 sm:h-80 w-full bg-slate-950">
              <Image
                src={selectedNews.image}
                alt={selectedNews.title}
                fill
                className="object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent"></div>

              {/* Close Button (X) */}
              <button
                onClick={() => setSelectedNews(null)}
                className="absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-black/60 hover:bg-black/90 text-white transition shadow-lg text-sm font-bold cursor-pointer"
                title="Close (Esc)"
                aria-label="Close"
              >
                ✕
              </button>

              {/* Header Badges & Titles */}
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className={`rounded-md px-2.5 py-0.5 text-xs font-bold uppercase border ${selectedNews.badgeStyle}`}>
                    {selectedNews.category}
                  </span>
                  <span className="rounded-md bg-white/20 backdrop-blur-sm px-2.5 py-0.5 text-xs font-bold text-white">
                    {selectedNews.year} · {selectedNews.date}
                  </span>
                  {selectedNews.isRecent && (
                    <span className="rounded-md bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white uppercase">
                      ළඟම සිදුවීම ✓
                    </span>
                  )}
                  <span className="rounded-md bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white uppercase">
                    {selectedNews.severity}
                  </span>
                </div>

                <h3 className="text-xl sm:text-3xl font-extrabold leading-tight text-white">
                  {selectedNews.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 font-medium">
                  {selectedNews.sinhalaTitle}
                </p>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 sm:p-8 space-y-6">
              {/* Location & Metadata */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 font-bold uppercase">Location: </span>
                  <strong className="text-slate-800">{selectedNews.location}</strong>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase">Province: </span>
                  <strong className="text-slate-800">{selectedNews.province} Province</strong>
                </div>
              </div>

              {/* Verified Impact Metrics Grid */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-rose-600 mb-3">
                  Documented Impact Statistics
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {selectedNews.impactStats.map((stat, i) => (
                    <div key={i} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 text-center">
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

              {/* Comprehensive Narrative Chronology */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                  Emergency Situation Chronology & Report
                </h4>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-normal">
                  {selectedNews.fullStory}
                </p>
              </div>

              {/* Response Agencies Deployed */}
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

              {/* Digital Lesson / Prevention Mechanism */}
              <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4">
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

              {/* Footer Controls & Next/Prev */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const prevIdx =
                        (ALL_NEWS_DATABASE.findIndex((n) => n.id === selectedNews.id) -
                          1 +
                          ALL_NEWS_DATABASE.length) %
                        ALL_NEWS_DATABASE.length;
                      setSelectedNews(ALL_NEWS_DATABASE[prevIdx]);
                    }}
                    className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition cursor-pointer"
                  >
                    ← Previous Story
                  </button>
                  <button
                    onClick={() => {
                      const nextIdx =
                        (ALL_NEWS_DATABASE.findIndex((n) => n.id === selectedNews.id) + 1) %
                        ALL_NEWS_DATABASE.length;
                      setSelectedNews(ALL_NEWS_DATABASE[nextIdx]);
                    }}
                    className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition cursor-pointer"
                  >
                    Next Story →
                  </button>
                </div>

                <button
                  onClick={() => setSelectedNews(null)}
                  className="rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                >
                  Close Bulletin
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <PublicFooter />
    </main>
  );
}
