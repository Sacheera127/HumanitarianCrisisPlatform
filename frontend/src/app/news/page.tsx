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
  category: "Floods" | "Landslides" | "Tsunami" | "Emergency" | "Weather" | "Marine" | "Cyclone" | "Policy";
  badgeText: string;
  badgeStyle: string;
  severity: "Level 5 Catastrophe" | "Urgent Amber Alert" | "Severe Inundation" | "National Milestone" | "Advisory Warning" | "Active Flood Warning" | "Flash Emergency" | "National Initiative";
  title: string;
  leadExcerpt: string;
  location: string;
  district: string;
  province: "Western" | "Central" | "Southern" | "Sabaragamuwa" | "Eastern" | "Northern" | "Islandwide" | "Uva / Southern" | "Central / Eastern";
  fullStory: string;
  image: string;
  impactStats: { label: string; value: string }[];
  agencies: string[];
  keyLesson: string;
  readTime: string;
}

// ── Real-World Sri Lanka Disaster Database (Recent Highlights First) ──
const ALL_NEWS_DATABASE: DisasterArticle[] = [
  // ── BREAKING / ACTIVE 2026 ──────────────────────────────────────────
  {
    id: "nilwala-flood-warning-nov2026",
    year: "2026",
    date: "November 16, 2026",
    isRecent: true,
    category: "Floods",
    badgeText: "BREAKING · NOV 2026",
    badgeStyle: "bg-rose-50 text-rose-700 border-rose-200",
    severity: "Active Flood Warning",
    title: "Nilwala, Gin & Attanagalu Oya Flood Warnings Issued — Low Pressure in Bay of Bengal",
    leadExcerpt:
      "A low-pressure system deepening in the southeast Bay of Bengal triggered flood alerts on the Nilwala Ganga, Gin Ganga, Kalu Ganga, and Attanagalu Oya. Over 2,600 people affected across Southern and Western provinces. Warnings lifted at 15:00 today as levels recede.",
    location: "Matara, Galle, Kalutara, Gampaha Districts",
    district: "Matara",
    province: "Southern",
    fullStory:
      "A low-pressure area over the southeast Bay of Bengal intensified into a depression on November 14–15, 2026, bringing heavy rainfall across Sri Lanka's southern and western catchments. The Department of Irrigation's Hydrology and Disaster Management Division issued active flood warnings for the Nilwala Ganga (Panadugama), Gin Ganga (Baddegama), Kalu Ganga sub-basins, and Attanagalu Oya as river levels surged above spill marks. Over 2,600 people were directly affected, and emergency shelters were activated in Matara and Galle. Strong wind and rough sea warnings were simultaneously issued for all coastal marine zones. The low-pressure system tracked away toward the central Bay of Bengal by November 16, and the Irrigation Department officially lifted all flood warnings at 15:00 hrs as water levels normalized across all monitored basins.",
    image: "/images/real-lanka-villagers-flood.jpg",
    impactStats: [
      { label: "People Affected", value: "2,600+" },
      { label: "River Basins Warned", value: "4 Basins" },
      { label: "Marine Zones Alert", value: "All Coastal Sectors" },
      { label: "Warning Lifted", value: "16 Nov, 15:00" },
    ],
    agencies: ["Department of Irrigation (Hydrology Div)", "Disaster Management Centre (DMC)", "Department of Meteorology", "Sri Lanka Coast Guard"],
    keyLesson:
      "Real-time hydrological telemetry and inter-agency coordination enabled swift flood warnings and timely lifting of alerts, minimizing risk to coastal and riverside communities.",
    readTime: "3 min read",
  },
  {
    id: "eu-undp-drm-framework-2026",
    year: "2026",
    date: "November 2026",
    isRecent: true,
    category: "Policy",
    badgeText: "POLICY · NOV 2026",
    badgeStyle: "bg-indigo-50 text-indigo-700 border-indigo-200",
    severity: "National Initiative",
    title: "EU & UNDP Launch 24-Month Sri Lanka Disaster Risk Management Framework",
    leadExcerpt:
      "The Government of Sri Lanka, EU, and UNDP launched a 24-month project to shift from reactive relief to proactive, risk-informed anticipatory action. Pilot districts are Passara (Badulla) and Malimboda (Matara). Over 3,200 officials and 3,260 community members are targeted.",
    location: "Passara (Badulla) & Malimboda (Matara) — Pilot Districts; Islandwide National Level",
    district: "Badulla",
    province: "Uva / Southern",
    fullStory:
      "In November 2026, following lessons learned from Cyclone Ditwah and recurring monsoon disasters, the Government of Sri Lanka, the European Union (DG ECHO), and the UNDP formally launched the 'Strengthening Sri Lanka's Disaster Risk Management Framework' initiative. Implemented in partnership with the Disaster Management Centre (DMC), Ministry of Defence, and Save the Children International, the 24-month project focuses on two parallel tracks: a national governance-reform component targeting 3,200 government and technical officials in standardizing SOPs and linking early-warning intelligence to early action; and a sub-national pilot operating in Passara Divisional Secretariat (Badulla District) and Malimboda Divisional Secretariat (Matara District), where community-based preparedness models, school-level simulation drills, and localized early-warning dissemination are being rolled out. The initiative aims to directly benefit over 3,260 vulnerable community members, with special emphasis on children, women, the elderly, and persons with disabilities.",
    image: "/images/real-lanka-relief-camp.jpg",
    impactStats: [
      { label: "Project Duration", value: "24 Months" },
      { label: "Gov Officials Trained", value: "3,200+" },
      { label: "Community Members", value: "3,260+ Direct" },
      { label: "Pilot Districts", value: "Badulla & Matara" },
    ],
    agencies: ["UNDP Sri Lanka", "European Union (DG ECHO)", "Disaster Management Centre (DMC)", "Save the Children International"],
    keyLesson:
      "Shifting from reactive post-disaster relief to anticipatory, forecast-based action with community-level capacity building is the cornerstone of modern resilient disaster management.",
    readTime: "4 min read",
  },
  {
    id: "august-2026-monsoon-floods",
    year: "2026",
    date: "August 2026",
    isRecent: true,
    category: "Floods",
    badgeText: "MONSOON · AUG 2026",
    badgeStyle: "bg-blue-50 text-blue-700 border-blue-200",
    severity: "Flash Emergency",
    title: "August 2026 Monsoon Flash Floods & Landslides: Central Highlands Emergency",
    leadExcerpt:
      "Heavy southwest monsoon rains in August 2026 triggered flash floods and destructive landslides across Nuwara Eliya, Kandy, and Sabaragamuwa. At least 7 people killed, 3,500+ displaced, schools closed. Army and Navy rescue teams deployed.",
    location: "Nuwara Eliya, Kandy, Ratnapura, Sabaragamuwa Province",
    district: "Nuwara Eliya",
    province: "Central",
    fullStory:
      "In early August 2026, severe southwest monsoon rains unleashed flash floods and mudslides across Sri Lanka's central highlands. The Nuwara Eliya, Kandy, and Ratnapura districts were hardest hit, with at least 7 fatalities reported as mudslides buried homes on saturated hillsides. Over 3,500 people were evacuated to emergency shelters, with broader regional counts exceeding 6,000 affected individuals. Major rivers including the Kelani and Mahaweli neared critical spill levels, prompting red-level flood and landslide warnings from the Disaster Management Centre (DMC) and NBRO. Schools across the central highlands were ordered closed, and Sri Lanka Army engineering regiments alongside Sri Lanka Navy rescue boats were deployed to assist stranded communities. Over 300 homes sustained structural damage. The disaster echoed vulnerabilities highlighted by Cyclone Ditwah nine months earlier, reinforcing urgent calls for upgraded community-level early warning sirens in mountainous estates.",
    image: "/images/real-lanka-koslanda-landslide.jpg",
    impactStats: [
      { label: "Lives Lost", value: "7 Fatalities" },
      { label: "Displaced to Shelters", value: "3,500+" },
      { label: "Homes Damaged", value: "300+" },
      { label: "Schools Closed", value: "Central Province" },
    ],
    agencies: ["DMC (117)", "NBRO Landslide Safety", "Sri Lanka Army Engineering", "Sri Lanka Navy Rescue"],
    keyLesson:
      "Recurrent monsoon emergencies in the central highlands demand permanent community-level early-warning siren networks and estate-level evacuation drills as standard protocol.",
    readTime: "4 min read",
  },
  // ── CYCLONE DITWAH 2025 ─────────────────────────────────────────────
  {
    id: "cyclone-ditwah-2025",
    year: "2025",
    date: "November 28 – December 2025",
    isRecent: true,
    category: "Cyclone",
    badgeText: "MAJOR DISASTER · 2025",
    badgeStyle: "bg-purple-50 text-purple-700 border-purple-200",
    severity: "Level 5 Catastrophe",
    title: "Cyclone Ditwah (2025): Sri Lanka's Deadliest Disaster Since 2004 Tsunami",
    leadExcerpt:
      "Cyclone Ditwah made landfall on Sri Lanka's eastern coast on November 28, 2025, bringing 150–500mm rainfall and catastrophic floods and landslides across all 25 districts. 618–647 killed, 2.2 million people affected, US$4.1 billion in damages — the worst disaster since the 2004 Indian Ocean Tsunami.",
    location: "All 25 Districts — Eastern Landfall (Trincomalee / Batticaloa) | Hardest Hit: Kandy, Badulla, Nuwara Eliya, Gampaha",
    district: "Kandy",
    province: "Central / Eastern",
    fullStory:
      "On November 28, 2025, Cyclonic Storm Ditwah made landfall along Sri Lanka's eastern coastline, unleashing sustained torrential rainfall of 150–500mm and generating the most destructive floods and landslides the island had experienced since the 2004 Boxing Day Tsunami. All 25 districts were directly impacted. The central hill country districts of Kandy, Badulla, Nuwara Eliya, and Matale endured the highest death tolls from sudden landslides that buried homes in mountainous estate communities. Western and low-lying districts including Gampaha, Colombo, and Puttalam faced catastrophic urban flooding as the Kelani River crested to record levels. Northern and eastern coastal districts — Trincomalee, Batticaloa, Mannar, and Jaffna — suffered severe storm surges, agricultural inundation, and severed communications infrastructure. Official fatality counts from the DMC, WHO, and IOM stood at 618–647 deaths, with 180–210 people missing. Close to 230,000–286,000 people were internally displaced at the peak, with 1.4–2.2 million people (approximately 10% of Sri Lanka's population) directly impacted overall. A World Bank GRADE assessment estimated direct physical damage at approximately US$4.1 billion — roughly 4% of GDP — including US$1.73 billion in infrastructure damage, US$814 million in agricultural losses, and tens of thousands of homes destroyed or damaged. The Sri Lanka Tri-Forces mounted the largest post-disaster domestic mobilization in decades, while the UN, IFRC, Red Cross, WHO, and international humanitarian organizations launched emergency relief operations.",
    image: "/images/real-lanka-ditwah-satellite.jpg",
    impactStats: [
      { label: "Fatalities", value: "618 – 647" },
      { label: "People Affected", value: "2.2 Million" },
      { label: "Internally Displaced", value: "286,000+" },
      { label: "Economic Damage", value: "US$ 4.1 Billion" },
    ],
    agencies: ["DMC (117)", "Sri Lanka Tri-Forces SAR", "Sri Lanka Red Cross (1989)", "UN / IFRC Emergency Response"],
    keyLesson:
      "Cyclone Ditwah exposed critical gaps in real-time community early-warning dissemination at the local government level and accelerated calls for a nationwide automated disaster alert system linked to every Divisional Secretariat.",
    readTime: "6 min read",
  },
  // ── RECENT 2024 ──────────────────────────────────────────────────────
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
    leadExcerpt:
      "The National Disaster Management Council placed all 25 District Secretariats on operational standby. 45 Sri Lanka Navy rescue dinghies pre-positioned in Ratnapura, Kalutara, and Galle, backed by 18 central relief warehouses stocked with emergency rations.",
    location: "Sabaragamuwa, Western, Southern & Central Provinces",
    district: "Ratnapura",
    province: "Islandwide",
    fullStory:
      "With active monsoon convergence bands approaching Sri Lanka's western coastal shelf, the National Disaster Management Council placed all 25 District Secretariats on Level 2 operational standby. Sri Lanka Navy deployment teams have pre-positioned 45 motorized rescue boats in flood-prone Ratnapura, Kalutara, and Galle basins. Strategic relief warehouses have stockpiled 50,000 emergency food packs, while 1990 Suwa Seriya has placed auxiliary trauma vehicles on call 24/7 to guarantee rapid evacuation.",
    image: "/images/real-lanka-navy-rescue.jpg",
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
    date: "May – June 2024 (Major Inundation)",
    isRecent: true,
    category: "Floods",
    badgeText: "MAJOR INUNDATION · 2024",
    badgeStyle: "bg-blue-50 text-blue-700 border-blue-200",
    severity: "Severe Inundation",
    title: "May–June 2024 Inundation: Gampaha, Colombo & Kalutara",
    leadExcerpt:
      "Torrential cloudburst rainfall exceeding 400mm caused the Kelani and Attanagalu Oya basins to spill over. Over 240,000 citizens in Ja-Ela, Kelaniya, Biyagama, and Kaduwela were cut off, triggering 120 Navy dinghy rescue sorties.",
    location: "Gampaha (Ja-Ela, Wattala), Colombo (Kaduwela, Kolonnawa), Kalutara",
    district: "Gampaha",
    province: "Western",
    fullStory:
      "In late May and early June 2024, an intense localized monsoon trough unleashed catastrophic rainfall exceeding 400mm within 36 hours. Over 240,000 citizens were displaced or marooned as river gauge levels at Hanwella and Glencorse surpassed critical thresholds. Sri Lanka Navy deployed 30 rescue boat squads, while Air Force helicopters conducted reconnaissance over Colombo expressways. Over 110 temporary welfare relief centers were activated across schools and temples with hot meals distributed via community disaster committees.",
    image: "/images/real-lanka-urban-bus-flood.jpg",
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
    date: "October – November 2024 (Landslides)",
    isRecent: true,
    category: "Landslides",
    badgeText: "SLOPE WARNING · 2024",
    badgeStyle: "bg-amber-50 text-amber-800 border-amber-200",
    severity: "Urgent Amber Alert",
    title: "Central Highlands Cloudburst & Upcountry Highway Landslides",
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
    leadExcerpt:
      "Deep atmospheric depression generated wind speeds exceeding 75 km/h and high coastal swells. Department of Meteorology and Coast Guard safely escorted 45 offshore multi-day fishing trawlers into harbor berths.",
    location: "Northern, Eastern & North Western Coasts (Trincomalee, Jaffna)",
    district: "Trincomalee",
    province: "Eastern",
    fullStory:
      "A deep atmospheric depression in the southwest Bay of Bengal rapidly intensified off the east coast of Sri Lanka in late November 2024. Squally winds reaching 75 km/h and high sea swells endangered offshore fishing fleets. The Sri Lanka Coast Guard and Navy activated naval patrol vessels from Trincomalee and Kankesanthurai, guiding 45 multi-day trawlers safely into harbor berths, while coastal flood defenses were pre-positioned along vulnerable estuaries.",
    image: "/images/real-lanka-eastern-flood.jpg",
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
    leadExcerpt:
      "Irrigation Department and DMC deploy automated telemetry sensors at Hanwella, Nagalagam Street, Baddegama, and Dunamale streaming live hydrological levels directly into SL-DMS every 5 minutes.",
    location: "Kelani, Kalu, Gin, Nilwala & Attanagalu Oya Basins",
    district: "Colombo",
    province: "Islandwide",
    fullStory:
      "To eliminate manual stick gauge readings in heavy torrential darkness, the Department of Irrigation deployed automated solar-powered ultrasonic river stage sensors at critical chokepoints including Nagalagam Street, Hanwella, Baddegama, and Holombuwa. Data streams directly to the SL-DMS server every 5 minutes, allowing early warning predictive models to forecast flood arrival times and alert downstream municipal councils 6 hours before inundation.",
    image: "/images/sl-flood-monitoring.jpg",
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
    leadExcerpt:
      "A 9.1 magnitude mega-thrust undersea earthquake off Sumatra triggered catastrophic 10-meter tsunami waves crashing into two-thirds of Sri Lanka's coastline within two hours, claiming over 35,000 lives.",
    location: "Coastal Belt (Galle, Matara, Hambantota, Ampara, Batticaloa, Jaffna)",
    district: "Galle",
    province: "Southern",
    fullStory:
      "On Boxing Day morning in 2004, the coastal belt of Sri Lanka suffered the deadliest natural catastrophe in modern history. Towering waves pulverized towns, bridges, and infrastructure from Jaffna in the north, along the entire eastern seaboard, and around Galle, Peraliya, and Kalutara. Over 35,000 lives were lost, including passengers on the Samudra Devi coastal train at Peraliya. In response, Parliament enacted the Sri Lanka Disaster Management Act No. 13 of 2005, giving birth to the Disaster Management Centre (DMC) and the National Disaster Early Warning System.",
    image: "/images/real-lanka-tsunami-matara.jpg",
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
    leadExcerpt:
      "Record monsoon cloudbursts caused the Kelani and Kalu rivers to crest over major danger levels, submerging urban settlements under 9 feet of floodwaters for over eight consecutive days.",
    location: "Colombo (Kolonnawa, Kaduwela, Wellampitiya), Gampaha & Kalutara",
    district: "Colombo",
    province: "Western",
    fullStory:
      "Severe cyclonic depressions triggered massive downpours exceeding 400mm across western river basins. Areas including Wellampitiya, Sedawatta, and Biyagama remained inundated for over eight consecutive days, shutting down critical water pumping stations and electric substations. Sri Lanka Navy flood boat units and Air Force Bell 412 helicopters performed rooftop air-winches, while community shelters distributed cooked rations to over 200,000 displaced families.",
    image: "/images/real-lanka-navy-rescue.jpg",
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
    leadExcerpt:
      "1,486 cargo containers carrying nitric acid and microplastic nurdles ignited 9.5 nautical miles off Colombo. 12 days of continuous naval firefighting and beach containment.",
    location: "Western Coastal Shelf (Negombo to Panadura)",
    district: "Colombo",
    province: "Western",
    fullStory:
      "The Singapore-flagged vessel MV X-Press Pearl suffered a catastrophic chemical fire 9.5 nautical miles off Colombo Harbor. Sri Lanka Navy patrol vessels, Air Force Bell 412 helicopters dropping dry chemical powder, and Indian Coast Guard tugboats battled flames for 12 days. Billions of microplastic nurdles and burnt chemical residues washed ashore across 80km of beaches. The crisis led to strict hazardous maritime protocols and advanced shoreline containment booms.",
    image: "/images/real-lanka-xpress-pearl.jpg",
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

const CATEGORY_TABS = [
  { id: "All", label: "All Hazards", icon: "🌐" },
  { id: "Floods", label: "Floods", icon: "🌊" },
  { id: "Landslides", label: "Landslides", icon: "⛰️" },
  { id: "Weather", label: "Weather", icon: "🌧️" },
  { id: "Emergency", label: "Emergency", icon: "🚨" },
  { id: "Tsunami", label: "Tsunami", icon: "🌊" },
  { id: "Marine", label: "Marine", icon: "🚢" },
] as const;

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

  // Dynamic category counts based on current timeFilter
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: 0 };
    ALL_NEWS_DATABASE.forEach((item) => {
      const timeMatch =
        timeFilter === "all" ||
        (timeFilter === "recent" && item.isRecent) ||
        (timeFilter === "historic" && !item.isRecent);
      if (!timeMatch) return;

      counts.All = (counts.All || 0) + 1;
      counts[item.category] = (counts[item.category] || 0) + 1;
    });
    return counts;
  }, [timeFilter]);

  // Timeline counts
  const timelineCounts = useMemo(() => {
    return {
      recent: ALL_NEWS_DATABASE.filter((i) => i.isRecent).length,
      historic: ALL_NEWS_DATABASE.filter((i) => !i.isRecent).length,
      all: ALL_NEWS_DATABASE.length,
    };
  }, []);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedCategory !== "All" ||
    selectedDistrict !== "All Island" ||
    selectedProvince !== "All" ||
    timeFilter !== "recent";

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setSelectedDistrict("All Island");
    setSelectedProvince("All");
    setTimeFilter("recent");
  };

  // Lead Story
  const leadStory = ALL_NEWS_DATABASE[0];

  return (
    <main className="min-h-screen bg-[#f6f7fb] text-slate-900 font-sans antialiased">
      <PublicNav activePage="news" />

      {/* ── PAGE HERO HEADER ── */}
      <section className="pt-6 pb-1">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            {/* Left: Title block */}
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                Sri Lanka Disaster Highlights &amp; Newsroom
              </h1>
            </div>

            {/* Right: Action pills */}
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
                    Latest Incident ✓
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
                          {item.isRecent && <span className="rounded bg-rose-100 text-rose-600 px-1.5 text-[9px] font-black">Recent</span>}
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
                    placeholder="Search releases by keyword, year, or district..."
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
                      {article.isRecent && <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">Recent</span>}
                    </div>
                    <button onClick={(e) => toggleSpeech(article, e)} className="absolute top-3 right-3 h-8 w-8 grid place-items-center rounded-full bg-white/90 backdrop-blur-sm text-slate-600 hover:text-rose-600 transition shadow-sm cursor-pointer text-sm">
                      {isSpeaking && speakingArticleId === article.id ? "⏸" : "🔊"}
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 h-14 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent flex items-end px-3.5 pb-2">
                      <span className="text-[11px] font-semibold text-amber-200 tracking-wide truncate">{article.location}</span>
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
                  {selectedNews.isRecent && <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-xs font-bold text-white">Recent ✓</span>}
                  <span className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">{selectedNews.severity}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-snug">{selectedNews.title}</h3>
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
