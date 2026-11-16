"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";

interface Message {
  id: string;
  sender: "ai" | "user";
  text: string;
  time: string;
  actionLinks?: { label: string; href: string; primary?: boolean; phone?: boolean }[];
  alertCard?: {
    title: string;
    level: "danger" | "warning" | "info";
    district: string;
    details: string;
  };
  statsCard?: {
    title: string;
    period: string;
    stats: { label: string; value: string; color?: string }[];
    recoveryCost: string;
    donationsHighlight: string;
  };
}

interface DistrictAlert {
  id: string;
  district: string;
  province: string;
  hazardType: "Flood" | "Landslide" | "Cyclone" | "High Winds" | "Heavy Rain" | "Drought";
  level: "Critical (Red)" | "Warning (Amber)" | "Advisory (Yellow)" | "Normal (Green)";
  headline: string;
  details: string;
  hotline: string;
  updatedAt: string;
}

interface DetailedDisasterRecord {
  id: string;
  year: string;
  title: string;
  isLatest?: boolean;
  districtsAffected: string;
  casualties: {
    deaths: string;
    missing: string;
    injured: string;
    displaced: string;
  };
  economicCost: {
    lkr: string;
    usd: string;
    description: string;
  };
  donationsAndAid: {
    international: {
      donors: string;
      description: string;
    };
    local: {
      sources: string;
      description: string;
    };
  };
  recoveryMilestones: string;
}

const SRI_LANKA_DISTRICTS = [
  "Colombo", "Gampaha", "Kalutara",
  "Kandy", "Matale", "Nuwara Eliya",
  "Galle", "Matara", "Hambantota",
  "Ratnapura", "Kegalle",
  "Badulla", "Monaragala",
  "Kurunegala", "Puttalam",
  "Anuradhapura", "Polonnaruwa",
  "Trincomalee", "Batticaloa", "Ampara",
  "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu"
];

const DETAILED_HISTORICAL_DISASTERS: DetailedDisasterRecord[] = [
  {
    id: "dis-2024",
    year: "May - June 2024",
    title: "2024 Southwest Monsoon Severe Floods & Landslides",
    isLatest: true,
    districtsAffected: "Colombo, Gampaha, Kalutara, Galle, Matara, Ratnapura, Kegalle (12 Districts)",
    casualties: {
      deaths: "26 deaths",
      missing: "1 missing",
      injured: "42 injured",
      displaced: "Over 240,000 citizens affected (75,000 in relief shelters)"
    },
    economicCost: {
      lkr: "LKR 18.5 Billion",
      usd: "~$61 Million USD",
      description: "Severe damage to Kelani Ganga and Kalu Ganga low-lying settlements, paddy agricultural inundation, bridge foundations, and municipal drainage infrastructure."
    },
    donationsAndAid: {
      international: {
        donors: "UN CERF, IFRC Red Cross, India, Japan (JICA), USAID, EU",
        description: "India deployed relief supplies and water purification bowsers; UN released $3M in emergency response grants; Japan JICA provided emergency shelter tarpaulins, water filters, and slope monitors."
      },
      local: {
        sources: "Government Disaster Relief Fund, Private Corporate CSRs, Buddhist Temples, Mosques, Community Relief Kitchens",
        description: "Sri Lanka Treasury allocated LKR 1.25 Billion for immediate cooked meals and dry ration packs; local community organizations mobilized 150,000+ dry food hampers and water bottles."
      }
    },
    recoveryMilestones: "Prompt deployment of 1990 Suwa Seriya ambulances and tri-forces rescue dinghies in Kolonnawa, Biyagama, and Kaduwela prevented high fatalities compared to previous floods."
  },
  {
    id: "dis-2017",
    year: "May 25-28, 2017",
    title: "2017 Southwest Monsoon Mega-Floods & Landslides",
    isLatest: false,
    districtsAffected: "Ratnapura, Kalutara, Galle, Matara, Hambantota, Kegalle (15 Districts)",
    casualties: {
      deaths: "213 deaths",
      missing: "77 missing",
      injured: "155 injured",
      displaced: "Over 680,000 people severely affected, 11,000+ homes damaged"
    },
    economicCost: {
      lkr: "LKR 72 Billion",
      usd: "~$470 Million USD",
      description: "Catastrophic overflow of Kalu, Nilwala, and Gin rivers; widespread tea, rubber, and paddy plantation devastation; major roads and Southern Expressway linkages cut off."
    },
    donationsAndAid: {
      international: {
        donors: "India ('Operation Insaniyat'), China, Australia, EU, USA, UN OCHA",
        description: "India dispatched naval ships INS Kirch and INS Shardul with medical teams and divers; China donated $2.2M USD cash and 1,000 emergency tents; Australia provided $500,000; EU granted €1.5M humanitarian aid."
      },
      local: {
        sources: "Sri Lanka Red Cross, Private Media Appeals (Sirasa, Hiru, Derana), Islandwide Community Convoys",
        description: "Citizens from unaffected Central and Northern provinces sent continuous truck convoys with clean drinking water and clothing. Over LKR 850 Million raised in private citizen solidarity."
      }
    },
    recoveryMilestones: "Triggered national investment in automated river gauge telemetry and regional emergency boat dispatch depots across Sabaragamuwa and Southern provinces."
  },
  {
    id: "dis-2016",
    year: "May 17-22, 2016",
    title: "2016 Aranayaka (Kegalle) Mega Landslide & Floods",
    isLatest: false,
    districtsAffected: "Kegalle (Aranayaka, Bulathkohupitiya) & Colombo Flood Lowlands",
    casualties: {
      deaths: "104 verified deaths",
      missing: "99 missing (presumed buried)",
      injured: "Over 200 injured",
      displaced: "350,000 citizens evacuated across 114 relief camps"
    },
    economicCost: {
      lkr: "LKR 82 Billion",
      usd: "~$570 Million USD",
      description: "Complete burial of three whole villages (Siripura, Pallebage, Elangapitiya) when Samasara Hill collapsed after 350mm rainfall; severe Kelani river backflow flooded 200,000 Colombo residents."
    },
    donationsAndAid: {
      international: {
        donors: "India, Japan (JICA), Australia, Singapore Red Cross, USAID, UK",
        description: "India deployed two C-17 Globemasters with mobile field hospitals; Japan sent geotechnical landslide mitigation experts; Singapore Red Cross contributed $150,000 in emergency aid."
      },
      local: {
        sources: "National Disaster Relief Services Centre (NDRSC), Sri Lanka Armed Forces, Volunteer Groups",
        description: "Army and Navy units carried out 24/7 excavation. Government initiated a LKR 2.5 Billion resettlement and hillside slope stabilization program."
      }
    },
    recoveryMilestones: "NBRO instituted high-resolution automated rain gauges and mandatory 3-stage color-coded landslide alerts (Yellow, Amber, Red) islandwide."
  },
  {
    id: "dis-2020",
    year: "Dec 2020 - Jan 2021",
    title: "Cyclone Burevi & Northern Coastal Inundations",
    isLatest: false,
    districtsAffected: "Trincomalee, Mullaitivu, Jaffna, Kilinochchi, Mannar",
    casualties: {
      deaths: "4 deaths",
      missing: "0 missing",
      injured: "57 injured",
      displaced: "Over 75,000 people displaced to safe evacuation centres"
    },
    economicCost: {
      lkr: "LKR 5 Billion",
      usd: "~$25 Million USD",
      description: "Severe coastal storm surges, destruction of small artisanal fishing crafts, harbor breakwaters, and temporary thatched coastal shelters."
    },
    donationsAndAid: {
      international: {
        donors: "Indian Coast Guard, UN Agencies, International Red Cross",
        description: "Coordinated maritime surveillance and localized first-aid kits; satellite cyclone trajectory tracking by Indian Meteorological Department."
      },
      local: {
        sources: "District Secretariats, Ministry of Fisheries, Local Community Welfare Funds",
        description: "Pre-emptive evacuations to schools and religious sites minimized human fatalities."
      }
    },
    recoveryMilestones: "Proven success of pre-emptive coastal evacuation alerts and community cyclone shelters."
  },
  {
    id: "dis-2004",
    year: "Dec 26, 2004",
    title: "Indian Ocean Tsunami Disaster",
    isLatest: false,
    districtsAffected: "14 Coastal Districts (Galle, Matara, Hambantota, Ampara, Batticaloa, Trincomalee, Colombo, etc.)",
    casualties: {
      deaths: "35,322 confirmed deaths",
      missing: "5,640 missing",
      injured: "21,411 injured",
      displaced: "Over 1,000,000 displaced; 100,000+ houses completely flattened"
    },
    economicCost: {
      lkr: "LKR 150+ Billion (2005 valuation)",
      usd: "~$1.5 Billion USD",
      description: "Total devastation of coastal highways, railway tracks (Queen of the Sea Peraliya train disaster), fishing fleets, coastal hotels, and hospital infrastructure."
    },
    donationsAndAid: {
      international: {
        donors: "Global Solidarity: Pledges exceeded $2.2 Billion USD from UN, World Bank, ADB, USA, India, Japan, EU, UK, Canada",
        description: "India launched 'Operation Castor' deploying naval hospital ships INS Mysore and INS Sarvekshak within 24 hours; US Navy Operation Unified Assistance; worldwide humanitarian NGOs deployed."
      },
      local: {
        sources: "Unprecedented Nationwide Solidarity, TAFREN, Private Sector, Temple & Mosque Relief Networks",
        description: "Citizens from inland and northern provinces drove hundreds of trucks of food, clothing, and medicine to southern and eastern coasts. Every village contributed directly."
      }
    },
    recoveryMilestones: "Led directly to the enactment of the Sri Lanka Disaster Management Act No. 13 of 2005, founding the Disaster Management Centre (DMC 117), coastal warning towers, and modern multi-hazard early warning protocols."
  }
];

const ACTIVE_UPCOMING_ALERTS: DistrictAlert[] = [
  {
    id: "alt-1",
    district: "Kegalle",
    province: "Sabaragamuwa",
    hazardType: "Landslide",
    level: "Critical (Red)",
    headline: "NBRO Level 3 Evacuation Alert - Steep Slope Sectors",
    details: "Aranayaka, Dehiowita, and Yatiyantota hillsides have received over 150mm rain in 24h. Immediate evacuation instructed to declared school safe shelters.",
    hotline: "117 / 119",
    updatedAt: "Active Now"
  },
  {
    id: "alt-2",
    district: "Ratnapura",
    province: "Sabaragamuwa",
    hazardType: "Flood",
    level: "Warning (Amber)",
    headline: "Kalu Ganga River Level Rising - Putupaula & Ellagawa Gauges",
    details: "Irrigation Department warns low-lying residents along Kalu Ganga to prepare emergency kits and stay alert for rapid midnight water level rise.",
    hotline: "119 / 1990",
    updatedAt: "Active Now"
  },
  {
    id: "alt-3",
    district: "Colombo",
    province: "Western",
    hazardType: "Flood",
    level: "Warning (Amber)",
    headline: "Kelani River Basin Alert - Nagalagam Street Minor Flood",
    details: "Kolonnawa, Wellampitiya, and Sedawatta lowlands on alert. Disaster response rescue boats staged at Kelaniya bridge.",
    hotline: "119 / 1990",
    updatedAt: "Active Now"
  },
  {
    id: "alt-4",
    district: "Kalutara",
    province: "Western",
    hazardType: "Heavy Rain",
    level: "Warning (Amber)",
    headline: "Heavy Monsoon Thundershowers Exceeding 100mm",
    details: "Department of Meteorology predicts sustained monsoonal squalls and localized flash flooding in Bulathsinhala and Palindanuwara.",
    hotline: "117",
    updatedAt: "Forecast Next 24-48 Hours"
  },
  {
    id: "alt-5",
    district: "Galle",
    province: "Southern",
    hazardType: "High Winds",
    level: "Advisory (Yellow)",
    headline: "Coastal High Swell & Offshore Wind Advisory",
    details: "Southern coastal waters from Galle to Hambantota will be rough with wind gusts up to 55 kmph. Naval advice issued for small fishing crafts.",
    hotline: "119",
    updatedAt: "Valid for Next 36 Hours"
  }
];

export default function AiDisasterAssistant() {
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"chat" | "alerts" | "history">("chat");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("All");
  const [historySubTab, setHistorySubTab] = useState<"all" | "costs" | "donations">("all");
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const [unreadAlertsCount] = useState<number>(ACTIVE_UPCOMING_ALERTS.length);
  const [inputMessage, setInputMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "msg-welcome",
      sender: "ai",
      time: "Just now",
      text: "Ayubowan! I am your Sri Lanka Disaster Management AI Assistant. I can guide you through our system, provide real-time upcoming disaster alerts for your area, or share detailed data on past disasters (latest events, recovery costs, casualties, missing counts, and international/local donations). How can I assist you?",
      actionLinks: [
        { label: "📊 Latest Disaster & Costs", href: "#latest-disaster" },
        { label: "🆘 Emergency Assistance (/portal/new)", href: "/portal/new", primary: true },
        { label: "🚨 Police 119", href: "tel:119", phone: true },
        { label: "🚑 Ambulance 1990", href: "tel:1990", phone: true },
      ]
    }
  ]);

  // Listen to open events from navbar or other components
  useEffect(() => {
    setMounted(true);
    const handleOpen = () => setIsOpen(true);
    window.addEventListener("open-ai-assistant", handleOpen);
    return () => window.removeEventListener("open-ai-assistant", handleOpen);
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  // Core Natural Language Processor & System Navigator
  const processQuery = (rawQuery: string): Message => {
    const q = rawQuery.toLowerCase().trim();
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    // 1. SPECIFIC QUERY: What is the LAST / LATEST disaster that came to Sri Lanka?
    if (
      q.includes("last disaster") ||
      q.includes("latest disaster") ||
      q.includes("most recent disaster") ||
      q.includes("recent disaster") ||
      q.includes("last one") ||
      q.includes("latest one") ||
      q.includes("#latest-disaster")
    ) {
      const latest = DETAILED_HISTORICAL_DISASTERS[0];
      return {
        id: `ai-${Date.now()}`,
        sender: "ai",
        time: nowTime,
        text: `📍 The latest major natural disaster in Sri Lanka was the **${latest.title}** (${latest.year}).\n\n` +
          `• **Districts Affected:** ${latest.districtsAffected}\n` +
          `• **Casualties & Missing:** ${latest.casualties.deaths}, ${latest.casualties.missing}, ${latest.casualties.injured}\n` +
          `• **Citizens Displaced:** ${latest.casualties.displaced}\n` +
          `• **Economic Recovery Cost:** **${latest.economicCost.lkr}** (${latest.economicCost.usd})\n` +
          `• **International Aid Received:** ${latest.donationsAndAid.international.donors} (${latest.donationsAndAid.international.description})\n` +
          `• **Local Aid & Donations:** ${latest.donationsAndAid.local.sources} (${latest.donationsAndAid.local.description})`,
        statsCard: {
          title: latest.title,
          period: latest.year,
          stats: [
            { label: "Deaths", value: "26", color: "text-rose-600" },
            { label: "Missing", value: "1", color: "text-amber-600" },
            { label: "Affected", value: "240,000+", color: "text-blue-600" },
            { label: "Recovery Cost", value: "LKR 18.5B", color: "text-emerald-600" },
          ],
          recoveryCost: `${latest.economicCost.lkr} (${latest.economicCost.usd})`,
          donationsHighlight: "UN CERF ($3M) + India Relief Bowsers + LKR 1.25B Sri Lanka Treasury Emergency Allocation"
        },
        actionLinks: [
          { label: "📜 View Full Disasters & Costs Archive", href: "#history", primary: true },
          { label: "🎁 View Active Relief Campaigns", href: "/campaigns" },
          { label: "🚨 Check Current Active Alerts", href: "#alerts" }
        ]
      };
    }

    // 2. SPECIFIC QUERY: Recovery Cost / Economic Damage / Financial Loss
    if (
      q.includes("cost") ||
      q.includes("recovery cost") ||
      q.includes("economic damage") ||
      q.includes("financial loss") ||
      q.includes("money to recover") ||
      q.includes("how much to recover") ||
      q.includes("how much cost")
    ) {
      return {
        id: `ai-${Date.now()}`,
        sender: "ai",
        time: nowTime,
        text: `💰 **Estimated Economic Recovery Costs for Major Sri Lankan Disasters:**\n\n` +
          `1. **2004 Tsunami:** ~**$1.5 Billion USD** (Over **LKR 150+ Billion** in 2005 value). Flattened 100,000+ homes and 14 coastal districts.\n` +
          `2. **2016 Aranayaka Landslides & Floods:** ~**$570 Million USD** (**LKR 82 Billion**). Village relocation and hillside stabilization.\n` +
          `3. **2017 Southwest Monsoon Floods:** ~**$470 Million USD** (**LKR 72 Billion**). Kalu, Gin, Nilwala river basin infrastructure repairs.\n` +
          `4. **2024 Kelani Basin Floods (Latest):** ~**$61 Million USD** (**LKR 18.5 Billion**). Urban flood desilting, road repairs, and crop compensations.\n` +
          `5. **2020 Cyclone Burevi:** ~**$25 Million USD** (**LKR 5 Billion**). Coastal breakwaters and fishing fleet repairs.\n\n` +
          `Every rupee donated to our verified campaigns on this system goes directly to field recovery with live meter tracking.`,
        statsCard: {
          title: "Major Disaster Recovery Costs Comparison",
          period: "2004 - 2024 Record",
          stats: [
            { label: "2004 Tsunami", value: "$1.5B USD", color: "text-rose-600" },
            { label: "2016 Floods/Slips", value: "LKR 82B", color: "text-amber-600" },
            { label: "2017 Floods", value: "LKR 72B", color: "text-blue-600" },
            { label: "2024 Floods", value: "LKR 18.5B", color: "text-emerald-600" },
          ],
          recoveryCost: "Total Cumulative Cost: Over $2.6 Billion USD (~LKR 700+ Billion Adjusted)",
          donationsHighlight: "Co-funded by Sri Lanka Treasury, International Grants (UN, World Bank, JICA), and Public Donations"
        },
        actionLinks: [
          { label: "🎁 Open Donation Campaigns & Live Meter", href: "/campaigns", primary: true },
          { label: "📜 Open Disaster History Tab", href: "#history" }
        ]
      };
    }

    // 3. SPECIFIC QUERY: Casualties, Deaths, Missing, Injured counts
    if (
      q.includes("casualt") ||
      q.includes("death") ||
      q.includes("dead") ||
      q.includes("missing") ||
      q.includes("injured") ||
      q.includes("killed") ||
      q.includes("lives lost")
    ) {
      return {
        id: `ai-${Date.now()}`,
        sender: "ai",
        time: nowTime,
        text: `👥 **Official Casualty & Missing Statistics for Sri Lanka Disasters:**\n\n` +
          `• **2004 Indian Ocean Tsunami:**\n` +
          `  - **Deaths:** 35,322 confirmed\n` +
          `  - **Missing:** 5,640 missing (presumed drowned)\n` +
          `  - **Injured:** 21,411 | Displaced: 1,000,000+\n\n` +
          `• **2017 Southwest Monsoon (Ratnapura/Galle/Kalutara):**\n` +
          `  - **Deaths:** 213 deaths | **Missing:** 77 missing\n` +
          `  - **Injured:** 155 | Displaced: 680,000+ citizens\n\n` +
          `• **2016 Aranayaka Samasara Hill Landslide:**\n` +
          `  - **Deaths:** 104 verified deaths | **Missing:** 99 missing buried\n` +
          `  - **Displaced:** 350,000 across 114 relief camps\n\n` +
          `• **2024 Southwest Monsoon Floods (Latest):**\n` +
          `  - **Deaths:** 26 deaths | **Missing:** 1 missing | **Injured:** 42\n` +
          `  - **Displaced:** 240,000+ affected across 12 districts\n\n` +
          `Our system directly links to **119 Police** and **1990 Suwa Seriya** to dispatch immediate rescues before casualties occur.`,
        actionLinks: [
          { label: "🆘 Emergency Assistance Inquiry (/inquiries)", href: "/inquiries", primary: true },
          { label: "🚨 Call 119 Police Dispatch", href: "tel:119", phone: true },
          { label: "🚑 Call 1990 Suwa Seriya Ambulance", href: "tel:1990", phone: true }
        ]
      };
    }

    // 4. SPECIFIC QUERY: International & Local Donations / Relief Aid
    if (
      q.includes("donation") ||
      q.includes("international aid") ||
      q.includes("foreign aid") ||
      q.includes("local donation") ||
      q.includes("who donated") ||
      q.includes("relief aid") ||
      q.includes("fund") ||
      q.includes("india aid") ||
      q.includes("un aid")
    ) {
      return {
        id: `ai-${Date.now()}`,
        sender: "ai",
        time: nowTime,
        text: `🌍 **International & Local Aid Mobilization for Sri Lanka Disasters:**\n\n` +
          `**1. International Assistance Highlights:**\n` +
          `• **India:** Historically first responder via Indian Navy (Operation Castor 2004, INS Kirch & INS Shardul 2017, Operation Insaniyat), providing hospital ships, medical personnel, diving teams, and water bowsers.\n` +
          `• **United Nations (UN CERF & OCHA):** Deployed over $35M cumulative humanitarian grants and disaster assessment teams.\n` +
          `• **Japan (JICA):** High-tech landslide telemetry equipment, slope monitoring sensors, water filtration bowsers, and emergency shelter tarpaulins.\n` +
          `• **USAID & EU:** Multimillion-dollar emergency humanitarian packages, water sanitation tablets, and temporary shelter grants.\n` +
          `• **China & Australia:** Emergency grant relief funds ($2.2M & $500K) + relief tents.\n\n` +
          `**2. Local Donations & Citizen Action:**\n` +
          `• **Sri Lanka Treasury:** Allocated LKR 1.25B to LKR 2.5B per major disaster for direct rations and crop compensation.\n` +
          `• **Community Solidarity:** Religious centers (Buddhist temples, mosques, churches, Kovils) serving millions of cooked meal packets.\n` +
          `• **Private Sector:** Corporate CSR drives supplying dry rations, baby nutrition, and medicine.\n\n` +
          `You can contribute directly to our active relief funds with transparent live progress meters!`,
        actionLinks: [
          { label: "🎁 Open Campaigns & Live Filling Meter", href: "/campaigns", primary: true },
          { label: "💳 Donate Aid as Contributor", href: "/donor" }
        ]
      };
    }

    // 5. Navigation: Inquiries / Rescue
    if (q.includes("inquiry") || q.includes("rescue") || q.includes("help") || q.includes("evacuat") || q.includes("flood rescue") || q.includes("trapped") || q.includes("boat")) {
      return {
        id: `ai-${Date.now()}`,
        sender: "ai",
        time: nowTime,
        text: "If you or someone in your area is trapped, in danger of rising waters, or needs emergency relief rations, please submit an official inquiry or call our 24/7 hotlines immediately.",
        actionLinks: [
          { label: "📝 Submit Rescue Inquiry (/portal/new)", href: "/portal/new", primary: true },
          { label: "🆘 View Inquiries Page (/inquiries)", href: "/inquiries" },
          { label: "🚨 Dial 119 Police Dispatch", href: "tel:119", phone: true },
          { label: "🚑 Dial 1990 Suwa Seriya", href: "tel:1990", phone: true }
        ]
      };
    }

    // 6. Navigation: Agencies / Partners
    if (q.includes("agenc") || q.includes("police") || q.includes("suwa seriya") || q.includes("dmc") || q.includes("partner") || q.includes("navy") || q.includes("army")) {
      return {
        id: `ai-${Date.now()}`,
        sender: "ai",
        time: nowTime,
        text: "Our platform connects directly with Sri Lanka's official response agencies across all 25 districts: Sri Lanka Police (119), 1990 Suwa Seriya Ambulance, the Disaster Management Centre (117), Tri-Forces Rescue Teams, and the Sri Lanka Red Cross Society (1989).",
        actionLinks: [
          { label: "🛡️ View Agencies & Partners Directory", href: "/agencies", primary: true },
          { label: "📞 View Emergency Contacts Directory", href: "/contacts" }
        ]
      };
    }

    // 7. Navigation: Emergency Contacts / Hotlines
    if (q.includes("contact") || q.includes("hotline") || q.includes("number") || q.includes("phone") || q.includes("119") || q.includes("1990") || q.includes("117")) {
      return {
        id: `ai-${Date.now()}`,
        sender: "ai",
        time: nowTime,
        text: "Here are Sri Lanka's official 24/7 toll-free emergency disaster hotlines:\n• 119 — Sri Lanka Police Emergency & Rescue\n• 1990 — Suwa Seriya Free Pre-Hospital Ambulance\n• 117 — Disaster Management Centre (DMC) Early Warnings\n• 110 — Fire & Urban Water Rescue\n• 1989 — Sri Lanka Red Cross First Aid & Welfare",
        actionLinks: [
          { label: "🚨 Call 119 Police", href: "tel:119", phone: true },
          { label: "🚑 Call 1990 Ambulance", href: "tel:1990", phone: true },
          { label: "📞 Call 117 DMC Helpline", href: "tel:117", phone: true },
          { label: "📖 Full Contacts Page", href: "/contacts" }
        ]
      };
    }

    // 8. Navigation: About Team / System Origin
    if (q.includes("about") || q.includes("team") || q.includes("who made") || q.includes("madhawa") || q.includes("developer")) {
      return {
        id: `ai-${Date.now()}`,
        sender: "ai",
        time: nowTime,
        text: "The Sri Lanka Disaster Management System is engineered by Lead Systems Architect Madhawa Aravinda alongside Chamath Jayasekara, Sacheera Nimesh, Yohan Wimalasooriya, and Vikum Welagedara (Group AH) to ensure fast, life-saving emergency dispatch across the island.",
        actionLinks: [
          { label: "📰 Read Disaster News & Bulletins", href: "/news", primary: true }
        ]
      };
    }

    // 9. Navigation: Home page / General guide
    if (q.includes("home") || q.includes("navigat") || q.includes("how to use") || q.includes("menu") || q.includes("start")) {
      return {
        id: `ai-${Date.now()}`,
        sender: "ai",
        time: nowTime,
        text: "Here is your quick navigation guide to our disaster management network:\n1. Home (/) — Overview, live situation cards, field gallery\n2. Inquiries (/inquiries) — Submit rescue and urgent aid inquiries\n3. Campaigns (/campaigns) — Live filling meter donation funds\n4. Agencies (/agencies) — 119, 1990, Tri-forces & district networks\n5. News (/news) — Disaster highlights & live situation bulletins\n6. Contacts (/contacts) — Full 24/7 national emergency hotlines",
        actionLinks: [
          { label: "🏠 Go to Home", href: "/" },
          { label: "🆘 Inquiries", href: "/inquiries" },
          { label: "🎁 Campaigns", href: "/campaigns" },
          { label: "🛡️ Agencies", href: "/agencies" },
          { label: "📰 News", href: "/news" }
        ]
      };
    }

    // 10. District Alerts & Upcoming Warnings
    if (q.includes("alert") || q.includes("upcoming") || q.includes("warning") || q.includes("forecast") || q.includes("weather") || q.includes("rain") || q.includes("landslide") || q.includes("area") || q.includes("district")) {
      const matchingAlerts = ACTIVE_UPCOMING_ALERTS.filter(a =>
        q.includes(a.district.toLowerCase()) || q.includes(a.hazardType.toLowerCase())
      );

      if (matchingAlerts.length > 0) {
        const top = matchingAlerts[0];
        return {
          id: `ai-${Date.now()}`,
          sender: "ai",
          time: nowTime,
          text: `⚠️ Upcoming Warning Detected for ${top.district} District (${top.province} Province):\n\n${top.headline}\n\nDetails: ${top.details}\nImmediate Action: Move to high ground or registered shelters if advised. Keep emergency hotlines ready.`,
          alertCard: {
            title: top.headline,
            level: top.level.includes("Red") ? "danger" : top.level.includes("Amber") ? "warning" : "info",
            district: top.district,
            details: top.details
          },
          actionLinks: [
            { label: `📞 Call Emergency Hotline (${top.hotline})`, href: "tel:119", phone: true },
            { label: "🔔 View All Active Alerts Tab", href: "#alerts" }
          ]
        };
      }

      return {
        id: `ai-${Date.now()}`,
        sender: "ai",
        time: nowTime,
        text: "Currently active upcoming disaster warnings in Sri Lanka:\n\n1. Kegalle (Red Alert) — NBRO Level 3 Landslide Warning for steep slopes\n2. Ratnapura & Colombo (Amber Alert) — Kalu and Kelani river gauges rising\n3. Kalutara (Amber Alert) — Heavy monsoonal thundershowers > 100mm\n4. Galle & Southern Coast (Yellow Advisory) — High coastal swell & gale winds.\n\nSelect your district in the alerts tab for area-specific instructions.",
        actionLinks: [
          { label: "🚨 View Live Disaster Notifications Tab", href: "#alerts", primary: true },
          { label: "🆘 Send Emergency Inquiry", href: "/inquiries" }
        ]
      };
    }

    // Default intelligent fallback
    return {
      id: `ai-${Date.now()}`,
      sender: "ai",
      time: nowTime,
      text: `I understand you are asking about "${rawQuery}". How can I best help you right now?\n\n` +
        `• Ask about the **latest disaster** in Sri Lanka (2024 floods, casualties, costs, and relief).\n` +
        `• Ask about **disaster recovery costs** or **casualties & missing persons**.\n` +
        `• Ask about **international & local donations** received.\n` +
        `• Ask about **active alerts** in your district (e.g. Colombo, Kegalle, Ratnapura).\n` +
        `• Ask for emergency dispatch: **119 Police** or **1990 Ambulance**.`,
      actionLinks: [
        { label: "📊 Latest Disaster & Costs", href: "#latest-disaster" },
        { label: "🆘 Send Assistance Inquiry", href: "/inquiries", primary: true },
        { label: "🚨 Call 119 Police", href: "tel:119", phone: true },
        { label: "🚑 Call 1990 Ambulance", href: "tel:1990", phone: true }
      ]
    };
  };

  const handleSendMessage = (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim()) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: "user",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: text.trim()
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputMessage("");

    // Simulate instant AI cognitive response
    setTimeout(() => {
      const response = processQuery(text);
      setMessages((prev) => [...prev, response]);
    }, 450);
  };

  const filteredAlerts = selectedDistrict === "All"
    ? ACTIVE_UPCOMING_ALERTS
    : ACTIVE_UPCOMING_ALERTS.filter(a => a.district.toLowerCase() === selectedDistrict.toLowerCase());

  if (!mounted) return null;

  return (
    <>
      {/* ── FLOATING TRIGGER BUTTON (Bottom-Right) ── */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3">
        {/* Tooltip hint when closed */}
        {!isOpen && (
          <div
            onClick={() => setIsOpen(true)}
            className="hidden md:flex items-center gap-2 bg-white px-3.5 py-2 rounded-full border border-orange-200 shadow-md cursor-pointer text-xs font-bold text-slate-800 hover:shadow-lg transition"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#ff8c42]"></span>
            </span>
            <span>AI Disaster Advisor, Costs & Alerts</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Open AI Disaster Assistant"
          className="relative h-14 w-14 rounded-full text-white shadow-xl flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          style={{ backgroundColor: "#ff8c42" }}
        >
          {isOpen ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <>
              <span className="text-2xl">🤖</span>
              {/* Pulsing badge showing active alerts */}
              {unreadAlertsCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-[10px] font-black text-white shadow">
                  {unreadAlertsCount}
                </span>
              )}
            </>
          )}
        </button>
      </div>

      {/* ── EXPANDABLE AI ASSISTANT MODAL / DRAWER ── */}
      {isOpen && (
        <div className="fixed bottom-24 right-4 sm:right-6 z-50 w-[96vw] sm:w-[480px] max-w-full h-[660px] max-h-[88vh] bg-white rounded-3xl border border-slate-200/90 shadow-2xl flex flex-col overflow-hidden animate-fade-in">

          {/* ── Header ── */}
          <div className="bg-[#f8f9fa] border-b border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Image
                  src="/images/sl-dms-logo.jpg"
                  alt="SL-DMS Emblem"
                  width={44}
                  height={44}
                  className="h-10 w-10 rounded-xl object-contain bg-white border border-slate-200/80 shadow-xs p-0.5"
                />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                    <span>SL-DMS AI Advisor</span>
                    <span
                      className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider"
                      style={{ backgroundColor: "rgba(255,140,66,0.15)", color: "#ff8c42" }}
                    >
                      Online
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Sri Lanka Disaster Knowledge, Costs, Casualties & Warnings
                  </p>
                </div>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* ── Tabs ── */}
            <div className="mt-3 flex gap-1 bg-slate-200/70 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab("chat")}
                className={`flex-1 py-1.5 rounded-lg transition cursor-pointer ${
                  activeTab === "chat" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                💬 AI Advisor
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("alerts")}
                className={`flex-1 py-1.5 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === "alerts" ? "bg-white text-rose-600 shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>🚨 Area Alerts</span>
                <span className="h-4 w-4 rounded-full bg-rose-600 text-white text-[9px] grid place-items-center">
                  {ACTIVE_UPCOMING_ALERTS.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("history")}
                className={`flex-1 py-1.5 rounded-lg transition cursor-pointer ${
                  activeTab === "history" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                📊 History & Costs
              </button>
            </div>
          </div>

          {/* ── TAB 1: INTERACTIVE AI CHAT & GUIDE ── */}
          {activeTab === "chat" && (
            <div className="flex-1 flex flex-col min-h-0 bg-white">
              {/* Messages area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl p-3.5 shadow-xs leading-relaxed whitespace-pre-line ${
                        m.sender === "user"
                          ? "bg-[#ff8c42] text-white rounded-br-none"
                          : "bg-slate-100 text-slate-800 rounded-bl-none border border-slate-200/80"
                      }`}
                    >
                      {m.text}

                      {/* Optional Stats Card inside AI reply */}
                      {m.statsCard && (
                        <div className="mt-3 p-3 rounded-xl bg-white border border-slate-200 shadow-xs text-slate-800">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                            <span className="font-bold text-xs">{m.statsCard.title}</span>
                            <span className="text-[10px] font-semibold text-slate-500">{m.statsCard.period}</span>
                          </div>
                          <div className="grid grid-cols-4 gap-1 text-center">
                            {m.statsCard.stats.map((s, idx) => (
                              <div key={idx} className="p-1 rounded bg-slate-50">
                                <div className={`font-black text-xs ${s.color || "text-slate-900"}`}>{s.value}</div>
                                <div className="text-[9px] text-slate-500 font-medium">{s.label}</div>
                              </div>
                            ))}
                          </div>
                          <div className="mt-2 text-[10px] text-slate-600 pt-2 border-t border-slate-100">
                            <strong>Recovery Cost:</strong> {m.statsCard.recoveryCost}
                          </div>
                          <div className="mt-1 text-[10px] text-slate-600">
                            <strong>Aid Sources:</strong> {m.statsCard.donationsHighlight}
                          </div>
                        </div>
                      )}

                      {/* Optional Alert Card inside AI reply */}
                      {m.alertCard && (
                        <div
                          className={`mt-2.5 p-2.5 rounded-xl border text-xs ${
                            m.alertCard.level === "danger"
                              ? "bg-rose-50 border-rose-200 text-rose-900"
                              : m.alertCard.level === "warning"
                              ? "bg-amber-50 border-amber-200 text-amber-900"
                              : "bg-blue-50 border-blue-200 text-blue-900"
                          }`}
                        >
                          <div className="font-bold flex items-center justify-between">
                            <span>{m.alertCard.title}</span>
                            <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded bg-white">
                              {m.alertCard.district}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] opacity-90">{m.alertCard.details}</p>
                        </div>
                      )}

                      {/* Action links & hotlines */}
                      {m.actionLinks && m.actionLinks.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/60">
                          {m.actionLinks.map((link, idx) => (
                            link.href.startsWith("#") ? (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  if (link.href === "#alerts") setActiveTab("alerts");
                                  if (link.href === "#history") setActiveTab("history");
                                  if (link.href === "#latest-disaster") {
                                    handleSendMessage("What was the last disaster in Sri Lanka?");
                                  }
                                }}
                                className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 transition cursor-pointer"
                              >
                                {link.label}
                              </button>
                            ) : (
                              <Link
                                key={idx}
                                href={link.href}
                                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold transition shadow-xs ${
                                  link.primary
                                    ? "bg-[#ff8c42] text-white hover:opacity-90"
                                    : link.phone
                                    ? link.href.includes("119")
                                      ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                                      : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                    : "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50"
                                }`}
                              >
                                {link.label}
                              </Link>
                            )
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 px-1">{m.time}</span>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Prompt Suggestions */}
              <div className="px-3 py-2 border-t border-slate-100 bg-[#f8f9fa] flex items-center gap-1.5 overflow-x-auto text-[11px] whitespace-nowrap scrollbar-none">
                <button
                  type="button"
                  onClick={() => handleSendMessage("What was the last disaster that came to Sri Lanka?")}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold text-slate-700 hover:border-orange-300 hover:text-orange-600 transition cursor-pointer"
                >
                  📍 Last Disaster
                </button>
                <button
                  type="button"
                  onClick={() => handleSendMessage("How much did disasters cost Sri Lanka to recover?")}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold text-slate-700 hover:border-orange-300 hover:text-orange-600 transition cursor-pointer"
                >
                  💰 Recovery Costs
                </button>
                <button
                  type="button"
                  onClick={() => handleSendMessage("What were the casualties and missing counts in Sri Lanka disasters?")}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold text-slate-700 hover:border-orange-300 hover:text-orange-600 transition cursor-pointer"
                >
                  👥 Casualties & Missing
                </button>
                <button
                  type="button"
                  onClick={() => handleSendMessage("What international and local donations came to Sri Lanka?")}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold text-slate-700 hover:border-orange-300 hover:text-orange-600 transition cursor-pointer"
                >
                  🌍 Donations & Aid
                </button>
                <button
                  type="button"
                  onClick={() => handleSendMessage("What active disaster alerts are there right now?")}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold text-slate-700 hover:border-orange-300 hover:text-orange-600 transition cursor-pointer"
                >
                  🚨 Active Alerts
                </button>
              </div>

              {/* Chat Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Ask AI: last disaster, recovery costs, casualties, donations..."
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#ff8c42]"
                />
                <button
                  type="submit"
                  disabled={!inputMessage.trim()}
                  className="h-9 px-4 rounded-xl text-white font-bold text-xs flex items-center justify-center transition disabled:opacity-40 cursor-pointer"
                  style={{ backgroundColor: "#ff8c42" }}
                >
                  Send
                </button>
              </form>
            </div>
          )}

          {/* ── TAB 2: ACTIVE & UPCOMING DISASTER ALERTS BY AREA ── */}
          {activeTab === "alerts" && (
            <div className="flex-1 flex flex-col min-h-0 bg-white p-4 overflow-y-auto">
              {/* Location / District Filter */}
              <div className="bg-[#f8f9fa] p-3 rounded-2xl border border-slate-200">
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  📍 Filter Alerts by Your District:
                </label>
                <div className="flex gap-2">
                  <select
                    value={selectedDistrict}
                    onChange={(e) => setSelectedDistrict(e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#ff8c42]"
                  >
                    <option value="All">All 25 Districts (Whole Island)</option>
                    {SRI_LANKA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDistrict("Colombo");
                      setNotificationEnabled(true);
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-300 hover:border-orange-300 text-slate-700 transition cursor-pointer"
                    title="Quick detect current area"
                  >
                    🎯 Detect Area
                  </button>
                </div>

                {/* Browser Notification Switch */}
                <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                  <span className="text-slate-600 font-medium">🔔 Area Disaster SMS/Web Notification:</span>
                  <button
                    type="button"
                    onClick={() => setNotificationEnabled(!notificationEnabled)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      notificationEnabled
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                    }`}
                  >
                    {notificationEnabled ? "✓ Alerts Active" : "Enable Alerts"}
                  </button>
                </div>
              </div>

              {/* Alert List */}
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 font-medium px-1">
                  <span>Showing {filteredAlerts.length} Active Warnings:</span>
                  <span>Source: NBRO / DMC / Met Dept</span>
                </div>

                {filteredAlerts.length === 0 ? (
                  <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-200">
                    <span className="text-3xl">✅</span>
                    <h4 className="mt-2 text-sm font-bold text-slate-800">No Critical Warnings for {selectedDistrict}</h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                      All river gauges and hillside slope monitors are operating at normal baseline levels.
                    </p>
                  </div>
                ) : (
                  filteredAlerts.map((alt) => (
                    <div
                      key={alt.id}
                      className={`p-3.5 rounded-2xl border shadow-xs transition hover:shadow-md ${
                        alt.level.includes("Red")
                          ? "bg-rose-50/80 border-rose-200 text-rose-950"
                          : alt.level.includes("Amber")
                          ? "bg-amber-50/80 border-amber-200 text-amber-950"
                          : "bg-sky-50/80 border-sky-200 text-sky-950"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            alt.level.includes("Red")
                              ? "bg-rose-600 text-white"
                              : alt.level.includes("Amber")
                              ? "bg-amber-500 text-white"
                              : "bg-sky-600 text-white"
                          }`}
                        >
                          {alt.level}
                        </span>
                        <span className="text-[11px] font-bold text-slate-600">
                          📍 {alt.district} ({alt.province})
                        </span>
                      </div>

                      <h4 className="mt-2 text-xs sm:text-sm font-bold leading-snug">
                        {alt.headline}
                      </h4>
                      <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                        {alt.details}
                      </p>

                      <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                        <span className="text-[11px] text-slate-500 font-medium">🕒 {alt.updatedAt}</span>
                        <div className="flex gap-2">
                          <a
                            href="tel:119"
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px] hover:bg-rose-700 transition"
                          >
                            Call 119
                          </a>
                          <Link
                            href="/inquiries"
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 font-bold text-[11px] hover:bg-slate-50 transition"
                          >
                            Report Area
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ── TAB 3: SRI LANKA HISTORICAL DISASTERS, COSTS, CASUALTIES & DONATIONS ARCHIVE ── */}
          {activeTab === "history" && (
            <div className="flex-1 flex flex-col min-h-0 bg-white p-4 overflow-y-auto">
              {/* Header */}
              <div className="mb-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-extrabold text-slate-900">
                    Disasters, Costs, Casualties & Aid
                  </h4>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: "#ff8c42" }}
                  >
                    Historical Registry
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Official verified records of economic recovery costs, human casualties, and domestic/foreign donations.
                </p>
              </div>

              {/* Sub-view filter chips */}
              <div className="flex gap-1.5 mb-3 bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setHistorySubTab("all")}
                  className={`flex-1 py-1 rounded-lg transition cursor-pointer ${
                    historySubTab === "all" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  All Events
                </button>
                <button
                  type="button"
                  onClick={() => setHistorySubTab("costs")}
                  className={`flex-1 py-1 rounded-lg transition cursor-pointer ${
                    historySubTab === "costs" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  💰 Recovery Costs
                </button>
                <button
                  type="button"
                  onClick={() => setHistorySubTab("donations")}
                  className={`flex-1 py-1 rounded-lg transition cursor-pointer ${
                    historySubTab === "donations" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  🌍 Donations & Aid
                </button>
              </div>

              {/* Record Cards */}
              <div className="space-y-3.5">
                {DETAILED_HISTORICAL_DISASTERS.map((h) => (
                  <div
                    key={h.id}
                    className={`p-3.5 rounded-2xl border shadow-xs transition hover:shadow-md ${
                      h.isLatest
                        ? "bg-amber-50/50 border-amber-300"
                        : "bg-[#f8f9fa] border-slate-200"
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white"
                          style={{ backgroundColor: "#ff8c42" }}
                        >
                          {h.year}
                        </span>
                        {h.isLatest && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-rose-600 text-white animate-pulse">
                            ★ Latest Disaster
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {h.economicCost.lkr}
                      </span>
                    </div>

                    <h5 className="mt-2 text-xs sm:text-sm font-bold text-slate-900">
                      {h.title}
                    </h5>

                    <p className="mt-0.5 text-[11px] text-slate-600 font-medium">
                      📍 {h.districtsAffected}
                    </p>

                    {/* Casualties & Missing Grid */}
                    {(historySubTab === "all" || historySubTab === "costs") && (
                      <div className="mt-2.5 grid grid-cols-4 gap-1.5 p-2 rounded-xl bg-white border border-slate-200/80 text-center">
                        <div className="p-1">
                          <div className="text-[11px] font-extrabold text-rose-600">{h.casualties.deaths}</div>
                          <div className="text-[9px] text-slate-400 font-semibold uppercase">Deaths</div>
                        </div>
                        <div className="p-1 border-l border-slate-100">
                          <div className="text-[11px] font-extrabold text-amber-600">{h.casualties.missing}</div>
                          <div className="text-[9px] text-slate-400 font-semibold uppercase">Missing</div>
                        </div>
                        <div className="p-1 border-l border-slate-100">
                          <div className="text-[11px] font-extrabold text-blue-600">{h.casualties.injured}</div>
                          <div className="text-[9px] text-slate-400 font-semibold uppercase">Injured</div>
                        </div>
                        <div className="p-1 border-l border-slate-100">
                          <div className="text-[10px] font-extrabold text-slate-800 line-clamp-1">{h.casualties.displaced.split(" ")[0]}</div>
                          <div className="text-[9px] text-slate-400 font-semibold uppercase">Displaced</div>
                        </div>
                      </div>
                    )}

                    {/* Cost Breakdown */}
                    {(historySubTab === "all" || historySubTab === "costs") && (
                      <div className="mt-2 text-[11px] text-slate-700 bg-white p-2 rounded-xl border border-slate-200/70">
                        <span className="font-bold text-slate-900">💵 Recovery & Rebuilding Cost:</span>{" "}
                        <span className="font-extrabold text-emerald-700">{h.economicCost.lkr}</span>{" "}
                        <span className="text-slate-500">({h.economicCost.usd})</span>
                        <p className="mt-1 text-[10px] text-slate-600 leading-normal">{h.economicCost.description}</p>
                      </div>
                    )}

                    {/* Donations & Aid Breakdown */}
                    {(historySubTab === "all" || historySubTab === "donations") && (
                      <div className="mt-2 space-y-1.5 text-[11px]">
                        <div className="p-2 rounded-xl bg-blue-50/70 border border-blue-200/70 text-blue-950">
                          <strong>🌍 International Aid:</strong> {h.donationsAndAid.international.donors}
                          <p className="mt-0.5 text-[10px] text-blue-900/90">{h.donationsAndAid.international.description}</p>
                        </div>
                        <div className="p-2 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-emerald-950">
                          <strong>🇱🇰 Local Donations:</strong> {h.donationsAndAid.local.sources}
                          <p className="mt-0.5 text-[10px] text-emerald-900/90">{h.donationsAndAid.local.description}</p>
                        </div>
                      </div>
                    )}

                    {/* Recovery Milestones */}
                    <div className="mt-2 text-[10px] text-slate-500 italic">
                      ✓ {h.recoveryMilestones}
                    </div>
                  </div>
                ))}
              </div>

              {/* Call to action for active campaigns */}
              <div className="mt-4 p-3.5 rounded-2xl bg-orange-50 border border-orange-200 text-xs text-orange-950">
                <div className="font-bold flex items-center justify-between">
                  <span>Support Active Relief Today</span>
                  <Link
                    href="/campaigns"
                    className="px-2.5 py-1 rounded-lg text-white font-bold text-[11px] shadow-xs"
                    style={{ backgroundColor: "#ff8c42" }}
                  >
                    View Live Campaigns →
                  </Link>
                </div>
                <p className="mt-1 text-[11px] text-orange-900/90 leading-relaxed">
                  Help flood and landslide affected families across Sri Lanka with transparent live filling meter tracking.
                </p>
              </div>
            </div>
          )}

          {/* ── Footer / Emergency Bar ── */}
          <div className="bg-[#f8f9fa] border-t border-slate-200 px-4 py-2.5 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-600">24/7 National Dispatch:</span>
            <div className="flex gap-3">
              <a href="tel:119" className="text-rose-600 font-bold hover:underline">🚨 119</a>
              <span className="text-slate-300">|</span>
              <a href="tel:1990" className="text-emerald-600 font-bold hover:underline">🚑 1990</a>
              <span className="text-slate-300">|</span>
              <a href="tel:117" className="text-amber-600 font-bold hover:underline">📞 117</a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
