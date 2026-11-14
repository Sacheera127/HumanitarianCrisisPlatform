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
  district: string;
  province: "Western" | "Central" | "Southern" | "Sabaragamuwa" | "Eastern" | "Northern" | "Islandwide";
  fullStory: string;
  image: string;
  impactStats: { label: string; value: string }[];
  agencies: string[];
  keyLesson: string;
  readTime: string;
}

// ── Real-World Sri Lanka Disaster Database (Recent Highlights First) ──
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
    district: "Ratnapura",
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
    date: "May – June 2024 (ළඟම මහා ගංවතුර)",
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
    district: "Gampaha",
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
    date: "October – November 2024 (ළඟම නායයෑම්)",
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
    district: "Badulla",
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
    district: "Trincomalee",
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
    district: "Colombo",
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
    district: "All Island",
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
    district: "Galle",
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
    district: "Kegalle",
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
    district: "Colombo",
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
    district: "Colombo",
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

// Live River Basins Telemetry Data
const LIVE_RIVER_TELEMETRY = [
  { river: "Kelani River", station: "Nagalagam St & Hanwella", level: "5.4 m", threshold: "5.0 m", status: "Minor Flood / Alert", color: "text-amber-600 bg-amber-50 border-amber-200" },
  { river: "Kalu River", station: "Putupaula & Ratnapura", level: "4.8 m", threshold: "4.5 m", status: "Rising / Alert", color: "text-amber-600 bg-amber-50 border-amber-200" },
  { river: "Gin River", station: "Baddegama", level: "3.2 m", threshold: "4.0 m", status: "Normalizing", color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  { river: "Nilwala River", station: "Panadugama", level: "2.8 m", threshold: "5.0 m", status: "Normal", color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
];

// High-Risk District Hotspots
const DISTRICT_HOTSPOTS = [
  { name: "All Island", count: ALL_NEWS_DATABASE.length },
  { name: "Colombo", count: ALL_NEWS_DATABASE.filter((i) => i.district === "Colombo" || i.district === "All Island").length },
  { name: "Gampaha", count: ALL_NEWS_DATABASE.filter((i) => i.district === "Gampaha").length },
  { name: "Ratnapura", count: ALL_NEWS_DATABASE.filter((i) => i.district === "Ratnapura").length },
  { name: "Kegalle", count: ALL_NEWS_DATABASE.filter((i) => i.district === "Kegalle").length },
  { name: "Badulla", count: ALL_NEWS_DATABASE.filter((i) => i.district === "Badulla").length },
  { name: "Galle", count: ALL_NEWS_DATABASE.filter((i) => i.district === "Galle").length },
  { name: "Trincomalee", count: ALL_NEWS_DATABASE.filter((i) => i.district === "Trincomalee").length },
];

export default function NewsPage() {
  const [selectedNews, setSelectedNews] = useState<DisasterArticle | null>(null);
  const [timeFilter, setTimeFilter] = useState<"recent" | "all" | "historic">("recent");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedProvince, setSelectedProvince] = useState<string>("All");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("All Island");
  const [isVerticalPaused, setIsVerticalPaused] = useState(false);
  const [activeVerticalIndex, setActiveVerticalIndex] = useState(0);

  // Text to Speech States
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingArticleId, setSpeakingArticleId] = useState<string | null>(null);

  // SMS Subscription Form State
  const [smsPhone, setSmsPhone] = useState("");
  const [smsDistrict, setSmsDistrict] = useState("Ratnapura");
  const [smsSubscribed, setSmsSubscribed] = useState(false);

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Auto-scroll the Vertical Ticker smoothly every 4 seconds
  useEffect(() => {
    if (isVerticalPaused || selectedNews !== null) return;
    const timer = setInterval(() => {
      setActiveVerticalIndex((prev) => (prev + 1) % ALL_NEWS_DATABASE.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [isVerticalPaused, selectedNews]);

  // Speech cleanup on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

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

  // Text-To-Speech implementation
  const toggleSpeech = (article: DisasterArticle, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast("Audio synthesis is not supported on your browser.");
      return;
    }

    if (isSpeaking && speakingArticleId === article.id) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setSpeakingArticleId(null);
      showToast("Audio briefing paused.");
      return;
    }

    window.speechSynthesis.cancel();
    const textToSpeak = `${article.title}. Location: ${article.location}. Situation report: ${article.leadExcerpt}`;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      setIsSpeaking(false);
      setSpeakingArticleId(null);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setSpeakingArticleId(null);
    };

    setIsSpeaking(true);
    setSpeakingArticleId(article.id);
    window.speechSynthesis.speak(utterance);
    showToast(`Playing audio briefing for "${article.title.slice(0, 30)}..." 🔊`);
  };

  // Official Print / Download SitRep
  const handlePrintSitRep = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  // SMS Alert Subscribe
  const handleSmsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsPhone || smsPhone.trim().length < 9) {
      showToast("Please enter a valid Sri Lankan mobile number (e.g. 077 123 4567)");
      return;
    }
    setSmsSubscribed(true);
    showToast(`Subscribed ${smsPhone} for ${smsDistrict} early warning SMS alerts! 📱`);
  };

  // Filtered articles
  const filteredArticles = useMemo(() => {
    return ALL_NEWS_DATABASE.filter((article) => {
      if (timeFilter === "recent" && !article.isRecent) return false;
      if (timeFilter === "historic" && article.isRecent) return false;

      const matchesDistrict =
        selectedDistrict === "All Island" ||
        article.district === selectedDistrict ||
        article.district === "All Island";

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

      return matchesDistrict && matchesSearch && matchesCategory && matchesProvince;
    });
  }, [timeFilter, selectedDistrict, searchQuery, selectedCategory, selectedProvince]);

  // Lead Story
  const leadStory = ALL_NEWS_DATABASE[0];

  return (
    <main className="min-h-screen bg-[#f6f7fb] text-slate-900 font-sans antialiased">
      <PublicNav activePage="news" />

      {/* ── PAGE HERO HEADER ── */}
      <section className="pt-6 pb-1">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            {/* Left: Title block (Single line, no extra badge) */}
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                Sri Lanka Disaster Highlights &amp; Newsroom
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 font-medium">
              </p>
            </div>

            {/* Right: Action pills (Compact spacing) */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => handlePrintSitRep()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-xs transition cursor-pointer"
              >
                <span>📥</span>
                <span>Official SitRep</span>
              </button>
              <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>25 Districts Live</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CONTENT BODY ── all sections below are inside one unified flow */}
      <div className="mx-auto max-w-7xl px-6 sm:px-8 py-5 flex flex-col gap-5">

        {/* ── COMMAND CENTER HERO (LEAD STORY + LIVE FEED) ── */}
        <section>
          <div className="grid lg:grid-cols-12 gap-6 items-stretch">

            {/* Lead Story Card */}
            <div
              onClick={() => setSelectedNews(leadStory)}
              className="lg:col-span-7 group rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer flex flex-col"
            >
              <div className="relative h-72 sm:h-80 w-full bg-slate-900 overflow-hidden">
                <Image src={leadStory.image} alt={leadStory.title} fill priority className="object-cover transition-transform duration-700 group-hover:scale-105 opacity-90" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <span className="rounded-full bg-rose-600 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                    {leadStory.badgeText}
                  </span>
                  <span className="rounded-full bg-black/50 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-white border border-white/20">
                    ළඟම සිදුවීම ✓
                  </span>
                </div>

                <button
                  onClick={(e) => toggleSpeech(leadStory, e)}
                  className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur-sm hover:bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-md transition cursor-pointer"
                >
                  {isSpeaking && speakingArticleId === leadStory.id ? "⏸ Pause" : "🔊 Listen"}
                </button>

                <div className="absolute bottom-5 left-6 right-6">
                  <div className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider mb-1.5">{leadStory.location}</div>
                  <h2 className="text-xl sm:text-2xl font-extrabold leading-snug text-white group-hover:text-amber-100 transition-colors">
                    {leadStory.title}
                  </h2>
                  <p className="text-xs text-slate-300 mt-1 line-clamp-1">{leadStory.sinhalaTitle}</p>
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <p className="text-sm text-slate-600 leading-relaxed">{leadStory.leadExcerpt}</p>
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-bold text-rose-600">⚡ {leadStory.impactStats[0].label}: {leadStory.impactStats[0].value}</span>
                    <span className="text-slate-300 hidden sm:inline">|</span>
                    <span className="text-slate-500 hidden sm:inline">{leadStory.impactStats[1].label}: {leadStory.impactStats[1].value}</span>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); setSelectedNews(leadStory); }}
                    className="shrink-0 rounded-xl px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 cursor-pointer"
                    style={{ backgroundColor: "#ff8c42" }}
                  >
                    Read Dossier ↗
                  </button>
                </div>
              </div>
            </div>

            {/* Live Feed Panel */}
            <div
              onMouseEnter={() => setIsVerticalPaused(true)}
              onMouseLeave={() => setIsVerticalPaused(false)}
              className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse"></span>
                  <span className="text-sm font-bold text-slate-800">Live Wire Stream</span>
                  <span className="text-xs text-slate-400 hidden sm:inline"></span>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setIsVerticalPaused(!isVerticalPaused)} className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-600 transition cursor-pointer">
                    {isVerticalPaused ? "▶" : "⏸"}
                  </button>
                  <button onClick={() => setActiveVerticalIndex((p) => (p - 1 + ALL_NEWS_DATABASE.length) % ALL_NEWS_DATABASE.length)} className="h-7 w-7 grid place-items-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-bold transition cursor-pointer">▲</button>
                  <button onClick={() => setActiveVerticalIndex((p) => (p + 1) % ALL_NEWS_DATABASE.length)} className="h-7 w-7 grid place-items-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-bold transition cursor-pointer">▼</button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {ALL_NEWS_DATABASE.slice(0, 6).map((item, idx) => {
                  const isActive = idx === activeVerticalIndex;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedNews(item)}
                      className={`group flex items-start gap-3 px-5 py-3.5 cursor-pointer transition-colors ${isActive ? "bg-rose-50/60" : "hover:bg-slate-50"}`}
                    >
                      <div className="relative h-14 w-14 shrink-0 rounded-xl overflow-hidden bg-slate-100">
                        <Image src={item.image} alt={item.title} fill className="object-cover group-hover:scale-105 transition-transform" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                          <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase border ${item.badgeStyle}`}>{item.category}</span>
                          {item.isRecent && <span className="rounded bg-rose-100 text-rose-600 px-1.5 text-[9px] font-black">ළඟම</span>}
                          <span className="text-[10px] text-slate-400">{item.date}</span>
                        </div>
                        <h4 className="text-xs font-semibold text-slate-900 group-hover:text-rose-600 transition-colors line-clamp-2 leading-snug">{item.title}</h4>
                      </div>
                      <span className="text-rose-500 text-xs font-bold pt-1 shrink-0 group-hover:translate-x-0.5 transition-transform">→</span>
                    </div>
                  );
                })}
              </div>

              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400">Auto-advancing · click to expand</span>
                <span className="text-xs font-bold text-rose-500">10 Bulletins</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── FILTER & SEARCH TOOLBAR (MODERN NEWSROOM STANDARD) ── */}
        <section>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm flex flex-col gap-3.5">
            {/* Row 1: Timeline Segmented Tabs & Search + District */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Timeline Tabs */}
              <div className="inline-flex p-1 rounded-xl bg-slate-100/90 border border-slate-200/80 shrink-0 self-start lg:self-auto">
                <button
                  onClick={() => setTimeFilter("recent")}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                    timeFilter === "recent"
                      ? "bg-white text-rose-600 shadow-2xs font-extrabold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>⚡</span>
                  <span>Recent (2024–2026)</span>
                </button>

                <button
                  onClick={() => setTimeFilter("all")}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    timeFilter === "all"
                      ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  All Records ({ALL_NEWS_DATABASE.length})
                </button>

                <button
                  onClick={() => setTimeFilter("historic")}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                    timeFilter === "historic"
                      ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>🏛️</span>
                  <span>Historic Archives</span>
                </button>
              </div>

              {/* Search & District Selector */}
              <div className="flex items-center gap-2 flex-1 lg:max-w-md">
                {/* Search Input */}
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                    🔍
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search releases by keyword..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-7 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:bg-white focus:outline-hidden transition"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                      title="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* District Dropdown (Replaces bulky horizontal scroll) */}
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 focus:border-[#ff8c42] focus:bg-white focus:outline-hidden transition shrink-0 cursor-pointer"
                >
                  {DISTRICT_HOTSPOTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name === "All Island" ? "📍 All Districts" : `📍 ${d.name}`} ({d.count})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 2: Category Filter Chips + Status */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                  Category:
                </span>
                {["All", "Floods", "Landslides", "Tsunami", "Emergency", "Weather", "Marine"].map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                        active
                          ? "text-white shadow-2xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                      style={{ backgroundColor: active ? "#ff8c42" : undefined }}
                    >
                      {cat === "All" ? "All Categories" : cat}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="text-slate-400 font-semibold">
                  Showing <strong className="text-slate-700">{filteredArticles.length}</strong> releases
                </span>
                {(searchQuery || selectedCategory !== "All" || selectedDistrict !== "All Island" || timeFilter !== "recent") && (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("All");
                      setSelectedDistrict("All Island");
                      setTimeFilter("recent");
                    }}
                    className="text-[#ff8c42] hover:underline font-bold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ── NEWS GRID ── */}
        <section>
          <div className="flex items-end justify-between mb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-rose-500 mb-1">
                {timeFilter === "recent" ? "Recent Highlights · 2024–2026" : "Verified Incident Reports"}
              </p>
              <h2 className="text-xl font-extrabold text-slate-900">
                {timeFilter === "recent" ? "Priority Disaster Wire" : "National Disaster Intelligence Archive"}
              </h2>
            </div>
            <span className="text-xs text-slate-400 font-medium hidden sm:block">Official Public Records</span>
          </div>

          {filteredArticles.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
              <span className="text-5xl">🔎</span>
              <h3 className="text-lg font-bold text-slate-800 mt-3">No Records Found</h3>
              <p className="text-sm text-slate-500 mt-1">Try adjusting your search or filters.</p>
              <button onClick={() => { setSearchQuery(""); setSelectedCategory("All"); setSelectedProvince("All"); setSelectedDistrict("All Island"); setTimeFilter("recent"); }} className="mt-5 rounded-xl px-5 py-2.5 text-sm font-bold text-white cursor-pointer" style={{ backgroundColor: "#ff8c42" }}>
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredArticles.map((article) => (
                <article
                  key={article.id}
                  onClick={() => setSelectedNews(article)}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md hover:-translate-y-1 hover:border-slate-300 transition-all duration-300 cursor-pointer overflow-hidden"
                >
                  {/* Card Image */}
                  <div className="relative h-48 w-full bg-slate-100">
                    <Image src={article.image} alt={article.title} fill className="object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase border ${article.badgeStyle}`}>{article.category}</span>
                      <span className="rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white">{article.year}</span>
                      {article.isRecent && <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">ළඟම</span>}
                    </div>
                    <button onClick={(e) => toggleSpeech(article, e)} className="absolute top-3 right-3 h-8 w-8 grid place-items-center rounded-full bg-white/90 backdrop-blur-sm text-slate-600 hover:text-rose-600 transition shadow-sm cursor-pointer text-sm">
                      {isSpeaking && speakingArticleId === article.id ? "⏸" : "🔊"}
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-black/60 to-transparent flex items-end px-3 pb-2">
                      <span className="text-[10px] font-semibold text-amber-300 uppercase tracking-wide">{article.location}</span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-col flex-1 p-5">
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                      <span className="font-semibold text-rose-500">{article.date}</span>
                      <span>{article.readTime}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-rose-600 transition-colors line-clamp-2 leading-snug">
                      {article.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-1">{article.sinhalaTitle}</p>
                    <p className="text-sm text-slate-600 mt-2 line-clamp-3 leading-relaxed flex-1">{article.leadExcerpt}</p>

                    <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700 truncate max-w-[65%]">
                        ⚡ {article.impactStats[0].label}: <strong className="text-rose-500">{article.impactStats[0].value}</strong>
                      </span>
                      <span className="text-xs font-bold text-rose-500 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                        Details <span>→</span>
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* ── LIVE RIVER WATER LEVEL & LANDSLIDE TELEMETRY WIDGET (BELOW NEWS) ── */}
        <section>
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            {/* Widget Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-sm font-bold text-slate-800">Live River Gauges &amp; Geo-Hazard Telemetry</span>
                <span className="hidden sm:inline text-xs text-slate-400 font-medium">— සජීවී ජල මට්ටම් &amp; නායයෑම් අනතුරු</span>
              </div>
              <span className="text-xs font-medium text-slate-400">Automated · Updated every 5 mins</span>
            </div>

            {/* River Cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 divide-x divide-slate-100">
              {LIVE_RIVER_TELEMETRY.map((item, idx) => (
                <div key={idx} className="p-5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{item.river}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{item.station}</div>
                    </div>
                    <span className={`shrink-0 text-[10px] font-bold uppercase px-2 py-1 rounded-lg border ${item.color}`}>
                      {item.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <span className="text-xs text-slate-400 font-medium">Gauge / Alert</span>
                    <span className="text-sm font-extrabold text-slate-900 tabular-nums">{item.level} / {item.threshold}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Landslide footer strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-slate-50 border-t border-slate-100">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-600">⛰️ NBRO Landslide Status:</span>
                <span className="rounded-lg bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-0.5 text-xs font-bold">
                  Level 2 Amber · Ratnapura &amp; Kegalle
                </span>
                <span className="rounded-lg bg-yellow-50 text-yellow-700 border border-yellow-200 px-2.5 py-0.5 text-xs font-bold">
                  Level 1 Watch · Kandy &amp; Nuwara Eliya
                </span>
              </div>
              <span className="text-xs text-slate-400">Source: NBRO &amp; Irrigation Dept Telemetry Grid</span>
            </div>
          </div>
        </section>

        {/* ── BOTTOM ACTION CARDS ── */}
        <section className="grid gap-5 md:grid-cols-2">

          {/* Report Incident */}
          <div className="rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 to-orange-50 p-7 flex flex-col justify-between gap-5 shadow-sm">
            <div>
              <span className="inline-block rounded-full bg-rose-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white mb-3">
                Citizen Eyewitness Dispatch
              </span>
              <h3 className="text-xl font-extrabold text-slate-900">
                Witnessing a Disaster Right Now?
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                ගංවතුර, නායයෑම් හෝ මාර්ග අවහිරතා — GPS සහිතව ක්ෂණිකව වාර්තා කරන්න.
              </p>
            </div>
            <Link href="/portal/new" className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-90 w-fit cursor-pointer" style={{ backgroundColor: "#ff8c42" }}>
              <span>🚨 Report Incident Now</span>
              <span>→</span>
            </Link>
          </div>

          {/* Emergency Quick Dial */}
          <div className="rounded-2xl border border-slate-200 bg-white p-7 flex flex-col justify-between gap-5 shadow-sm">
            <div>
              <span className="inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider mb-3" style={{ backgroundColor: "rgba(255,140,66,0.1)", color: "#ff8c42" }}>
                Emergency Hotlines
              </span>
              <h3 className="text-xl font-extrabold text-slate-900">
                Need Immediate Help?
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Direct lines to Police 119, Suwa Seriya 1990, and DMC 117.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a href="tel:119" className="rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2.5 text-sm font-bold text-white transition">🚨 Police 119</a>
              <a href="tel:1990" className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white transition">🚑 Suwa Seriya 1990</a>
              <a href="tel:117" className="rounded-xl bg-amber-600 hover:bg-amber-500 px-4 py-2.5 text-sm font-bold text-white transition">📞 DMC 117</a>
              <Link href="/inquiries" className="rounded-xl px-4 py-2.5 text-sm font-bold text-white transition" style={{ backgroundColor: "#ff8c42" }}>🆘 Online</Link>
            </div>
          </div>
        </section>

        {/* ── SMS SUBSCRIPTION ── */}
        <section>
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="max-w-lg">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">📲 Early Warning Alerts</span>
              <h3 className="mt-1 text-xl font-extrabold text-slate-900">Get Flood &amp; Landslide SMS Alerts Free</h3>
              <p className="mt-1.5 text-sm text-slate-500"></p>
            </div>
            {smsSubscribed ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-semibold text-emerald-700">
                ✓ Subscribed! Alerts for {smsDistrict} will be sent to {smsPhone}.
              </div>
            ) : (
              <form onSubmit={handleSmsSubmit} className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                <select value={smsDistrict} onChange={(e) => setSmsDistrict(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-[#ff8c42] focus:outline-none">
                  {["Ratnapura", "Kegalle", "Kalutara", "Colombo", "Gampaha", "Galle", "Badulla", "Kandy", "Matara"].map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <input type="tel" value={smsPhone} onChange={(e) => setSmsPhone(e.target.value)} placeholder="07X XXX XXXX" className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:outline-none" />
                <button type="submit" className="rounded-xl px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 transition cursor-pointer" style={{ backgroundColor: "#ff8c42" }}>Subscribe Free</button>
              </form>
            )}
          </div>
        </section>

      </div>{/* end unified content wrapper */}

      {/* ── INCIDENT POPUP MODAL ── */}
      {selectedNews && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-sm" onClick={() => setSelectedNews(null)}>
          <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200">
            {/* Modal Hero Image */}
            <div className="relative h-60 sm:h-72 w-full bg-slate-900">
              <Image src={selectedNews.image} alt={selectedNews.title} fill className="object-cover opacity-85" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/50 to-transparent" />
              <button onClick={() => setSelectedNews(null)} className="absolute top-4 right-4 h-9 w-9 grid place-items-center rounded-full bg-black/60 hover:bg-black/90 text-white text-sm font-bold transition cursor-pointer" aria-label="Close">✕</button>
              <div className="absolute bottom-5 left-6 right-6">
                <div className="flex flex-wrap gap-1.5 mb-2">
                  <span className={`rounded-md px-2 py-0.5 text-xs font-bold uppercase border ${selectedNews.badgeStyle}`}>{selectedNews.category}</span>
                  <span className="rounded-md bg-white/20 backdrop-blur-sm px-2 py-0.5 text-xs text-white">{selectedNews.year} · {selectedNews.date}</span>
                  {selectedNews.isRecent && <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-xs font-bold text-white">ළඟම ✓</span>}
                  <span className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">{selectedNews.severity}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-snug">{selectedNews.title}</h3>
                <p className="text-sm text-slate-300 mt-1">{selectedNews.sinhalaTitle}</p>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 space-y-6">
              {/* Meta bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-sm">
                  <span className="text-slate-400 font-medium">Location: </span>
                  <strong className="text-slate-800">{selectedNews.location}</strong>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => toggleSpeech(selectedNews)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer">
                    {isSpeaking && speakingArticleId === selectedNews.id ? "⏸ Pause" : "🔊 Listen"}
                  </button>
                  <button onClick={() => handlePrintSitRep()} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer">
                    🖨️ Print SitRep
                  </button>
                </div>
              </div>

              {/* Impact stats */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-rose-500 mb-3">Documented Impact</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {selectedNews.impactStats.map((stat, i) => (
                    <div key={i} className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                      <div className="text-xl font-extrabold text-rose-600 tabular-nums">{stat.value}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Full story */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Situation Report</h4>
                <p className="text-sm text-slate-700 leading-relaxed">{selectedNews.fullStory}</p>
              </div>

              {/* Agencies */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Response Agencies</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedNews.agencies.map((a, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700">🛡️ {a}</span>
                  ))}
                </div>
              </div>

              {/* Key lesson */}
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex gap-3">
                <span className="text-lg shrink-0">💡</span>
                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wider text-amber-800">Why SL-DMS Was Built</h5>
                  <p className="mt-1 text-sm text-amber-800 leading-relaxed">{selectedNews.keyLesson}</p>
                </div>
              </div>

              {/* Footer nav */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex gap-2">
                  <button onClick={() => { const p = (ALL_NEWS_DATABASE.findIndex((n) => n.id === selectedNews.id) - 1 + ALL_NEWS_DATABASE.length) % ALL_NEWS_DATABASE.length; setSelectedNews(ALL_NEWS_DATABASE[p]); }} className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 transition cursor-pointer">← Prev</button>
                  <button onClick={() => { const n = (ALL_NEWS_DATABASE.findIndex((n) => n.id === selectedNews.id) + 1) % ALL_NEWS_DATABASE.length; setSelectedNews(ALL_NEWS_DATABASE[n]); }} className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 transition cursor-pointer">Next →</button>
                </div>
                <button onClick={() => setSelectedNews(null)} className="rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2 text-xs font-bold text-white transition cursor-pointer">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-slate-900 text-white px-5 py-3 text-sm font-semibold shadow-2xl border border-slate-800">
          {toastMessage}
        </div>
      )}

      <PublicFooter />
    </main>
  );
}
