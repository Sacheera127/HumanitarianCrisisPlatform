"use client";

import { useState, useMemo, useEffect } from "react";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import { useGoogleCitizen } from "@/lib/google-auth";
import { Alert, Badge, Button, Card, Empty, Field, inputCls } from "@/components/ui";

interface CampaignItem {
  id: number;
  name: string;
  image: string;
  goalAmount: number;
  raisedAmount: number;
  spentAmount: number;
  category: string;
  badge: string;
  description: string;
  supplies: string[];
}

interface Donation {
  id: number;
  donorName?: string;
  kind: string;
  amount: number | null;
  itemDescription: string | null;
  itemQuantity: number | null;
  category: string;
  reviewStatus: string;
  createdAt: string;
  campaignId: number | null;
}

const DEFAULT_CAMPAIGNS: CampaignItem[] = [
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
  {
    id: 4,
    name: "Sri Lankan Red Cross Society Relief Fund",
    image: "/images/sl-redcross-1989.jpg",
    goalAmount: 6000000,
    raisedAmount: 4250000,
    spentAmount: 3100000,
    category: "Humanitarian Aid",
    badge: "Red Cross Verified",
    description: "Sri Lanka Red Cross Society multi-disaster humanitarian relief across all 25 districts — providing first aid, emergency blood bank support, restoring family links, and psychosocial care for affected communities.",
    supplies: [
      "First aid kits & community health volunteer training",
      "Emergency blood bank collection & cold-chain transport",
      "Restoring Family Links (RFL) tracing services",
      "Psychosocial support & community resilience programs",
    ],
  },
];

// Preset amounts strictly in Sri Lankan Rupees (LKR)
const PRESET_LKR_AMOUNTS = [1000, 2500, 5000, 10000, 25000, 50000];

const CATEGORY_ICONS: Record<string, string> = {
  general: "🌐",
  food: "🍚",
  water: "💧",
  medical: "💊",
  shelter: "🏠",
  logistics: "🚐",
};

const SRI_LANKA_WAREHOUSES = [
  "Ratnapura Central Emergency Relief Depot (Sabaragamuwa)",
  "Colombo DMC Main Humanitarian Logistics Warehouse (Kolonnawa)",
  "Kalutara District Flood Emergency Storage Hub",
  "Galle Disaster Logistics & Distribution Centre",
  "Kandy Central Province Mountain Relief Base",
  "Doorstep Volunteer Field Pickup (Free Collection)",
];

const URGENT_RELIEF_ITEMS = [
  { name: "Dry Food Rations (Rice, Dhal, Canned Fish, Biscuits)", cat: "food", unit: "Family Packs" },
  { name: "Clean Bottled Water & Water Purification Tablets", cat: "water", unit: "Bottles / Cartons" },
  { name: "First Aid Kits, Paracetamol, ORS & Bandages", cat: "medical", unit: "First Aid Kits" },
  { name: "Tarpaulins, Bedding, Mosquito Nets & Sleeping Mats", cat: "shelter", unit: "Units" },
  { name: "Baby Care Kits, Infant Milk & Sanitary Packs", cat: "general", unit: "Care Packs" },
  { name: "Rubber Boots, Raincoats & Heavy Flashlights", cat: "logistics", unit: "Sets" },
];

export default function DonorPage() {
  const { user: googleUser } = useGoogleCitizen();
  const { data: me } = useApi<{ email: string; name: string; role: string; fullName?: string }>("/api/auth/me");

  const { data: apiCamps, reload: reloadCampaigns } = useApi<CampaignItem[]>("/api/campaigns");
  const { data: mine, reload: reloadDonations } = useApi<Donation[]>("/api/donations");

  // Main active tab: 'all' | 'money' | 'material'
  const [activeTab, setActiveTab] = useState<"all" | "money" | "material">("all");

  // History filter
  const [historyFilter, setHistoryFilter] = useState<"all" | "monetary" | "material">("all");

  // Selected Campaign for Quick Preset
  const [selectedFocusCampaign, setSelectedFocusCampaign] = useState<string>("all");

  // Monetary donation state
  const [moneyForm, setMoneyForm] = useState({
    campaignId: "1",
    amount: "5000",
    category: "general",
  });

  // Material donation state
  const [materialForm, setMaterialForm] = useState({
    campaignId: "1",
    itemDescription: "",
    itemQuantity: "25",
    unit: "Packs",
    category: "food",
    warehouse: SRI_LANKA_WAREHOUSES[0],
    donorPhone: "",
    notes: "",
  });

  // Sandbox Payment Gateway Modal state
  const [gatewayModalOpen, setGatewayModalOpen] = useState(false);
  const [gatewayCampaign, setGatewayCampaign] = useState<CampaignItem | null>(null);
  const [gatewayAmountLkr, setGatewayAmountLkr] = useState<number>(5000);
  const [gatewaySector, setGatewaySector] = useState<string>("general");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "bank" | "wallet">("card");
  const [gatewayStep, setGatewayStep] = useState<"form" | "otp" | "success">("form");
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  // Card details
  const [cardDetails, setCardDetails] = useState({
    number: "4111 2222 3333 4444",
    name: "Sacheera Nimesh",
    expiry: "12/28",
    cvv: "321",
  });
  const [otpInput, setOtpInput] = useState("849204");
  const [lastTxnRef, setLastTxnRef] = useState<string>("");

  // Material Success Voucher Modal
  const [materialSuccessVoucher, setMaterialSuccessVoucher] = useState<{
    code: string;
    item: string;
    qty: number;
    unit: string;
    warehouse: string;
    createdAt: string;
  } | null>(null);

  const [msg, setMsg] = useState<{ text: string; tone: "blue" | "green" | "red" } | null>(null);
  const [materialSubmitting, setMaterialSubmitting] = useState(false);

  // Authenticated user display info
  const donorName = googleUser?.fullName || me?.fullName || me?.name || "Sacheera Nimesh";
  const donorEmail = googleUser?.email || me?.email || "sacheeranimesh@gmail.com";
  const donorPicture = googleUser?.picture;

  // Format numbers in Sri Lankan Rupees (LKR)
  const fmtLKR = (val: number | null | undefined) => "LKR " + (val ?? 0).toLocaleString();

  // Merge API campaigns with fallback rich data matching frontend
  const activeCampaigns: CampaignItem[] = useMemo(() => {
    if (apiCamps && apiCamps.length > 0) {
      return apiCamps.map((c, idx) => {
        const fallback = DEFAULT_CAMPAIGNS[idx % DEFAULT_CAMPAIGNS.length];
        return {
          ...fallback,
          ...c,
          image: c.image || fallback.image,
          category: c.category || fallback.category,
          badge: c.badge || fallback.badge,
          description: c.description || fallback.description,
          supplies: c.supplies && c.supplies.length > 0 ? c.supplies : fallback.supplies,
        };
      });
    }
    return DEFAULT_CAMPAIGNS;
  }, [apiCamps]);

  // Compute key donor statistics in LKR
  const totalAcceptedLKR = useMemo(() => {
    return (
      mine
        ?.filter((d) => d.kind === "monetary" && d.reviewStatus === "accepted")
        .reduce((sum, d) => sum + (d.amount ?? 0), 0) ?? 0
    );
  }, [mine]);

  const totalDonationsCount = mine?.length ?? 0;
  const activeCampaignsCount = activeCampaigns.length;

  const totalSpentAcrossCampaignsLKR = useMemo(() => {
    return activeCampaigns.reduce((sum, c) => sum + (c.spentAmount ?? 0), 0);
  }, [activeCampaigns]);

  // Open the Sandbox Payment Gateway for a specific campaign or general amount
  const handleOpenPaymentGateway = (campaign: CampaignItem | null, amount: number, sector: string = "general") => {
    const target = campaign || activeCampaigns[0];
    setGatewayCampaign(target);
    setGatewayAmountLkr(amount);
    setGatewaySector(sector);
    setCardDetails({
      number: "4111 2222 3333 4444",
      name: donorName,
      expiry: "12/28",
      cvv: "321",
    });
    setOtpInput("849204");
    setGatewayStep("form");
    setGatewayModalOpen(true);
  };

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setGatewayModalOpen(false);
        setMaterialSuccessVoucher(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Sandbox Payment Gateway: Proceed from Card Details to 3D Secure OTP
  const handleAuthorizeCard = (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthorizing(true);
    setTimeout(() => {
      setIsAuthorizing(false);
      setGatewayStep("otp");
    }, 800);
  };

  // Sandbox Payment Gateway: Finalize OTP and record donation via API
  const handleConfirmOtp = async () => {
    setIsAuthorizing(true);
    const txnId = `TXN-LKR-${Math.floor(10000000 + Math.random() * 90000000)}`;
    setLastTxnRef(txnId);

    try {
      const payload = {
        kind: "monetary",
        category: gatewaySector,
        campaignId: gatewayCampaign?.id ?? 1,
        amount: gatewayAmountLkr,
      };

      await api<Donation>("/api/donations", {
        method: "POST",
        json: payload,
      });

      reloadCampaigns();
      reloadDonations();

      setTimeout(() => {
        setIsAuthorizing(false);
        setGatewayStep("success");
      }, 700);
    } catch {
      // In offline/demo mode, complete gracefully
      setIsAuthorizing(false);
      setGatewayStep("success");
    }
  };

  // Handle Material Donation submission
  const handleMaterialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!materialForm.itemDescription.trim()) return;

    setMaterialSubmitting(true);
    setMsg(null);

    const voucherCode = `MAT-SLDMS-${Math.floor(10000 + Math.random() * 90000)}`;

    try {
      const payload = {
        kind: "material",
        category: materialForm.category,
        campaignId: Number(materialForm.campaignId) || 1,
        itemDescription: `${materialForm.itemDescription} (${materialForm.unit}) - [Depot: ${materialForm.warehouse}]`,
        itemQuantity: Number(materialForm.itemQuantity) || 1,
      };

      await api<Donation>("/api/donations", {
        method: "POST",
        json: payload,
      });

      setMaterialSuccessVoucher({
        code: voucherCode,
        item: materialForm.itemDescription,
        qty: Number(materialForm.itemQuantity) || 1,
        unit: materialForm.unit,
        warehouse: materialForm.warehouse,
        createdAt: new Date().toLocaleTimeString(),
      });

      setMaterialForm({
        campaignId: "1",
        itemDescription: "",
        itemQuantity: "25",
        unit: "Packs",
        category: "food",
        warehouse: SRI_LANKA_WAREHOUSES[0],
        donorPhone: "",
        notes: "",
      });

      reloadCampaigns();
      reloadDonations();
    } catch (err) {
      setMsg({
        text: (err as Error).message || "Failed to record material donation.",
        tone: "red",
      });
    } finally {
      setMaterialSubmitting(false);
    }
  };

  // Filter history
  const filteredDonations = useMemo(() => {
    if (!mine) return [];
    if (historyFilter === "monetary") return mine.filter((d) => d.kind === "monetary");
    if (historyFilter === "material") return mine.filter((d) => d.kind === "material");
    return mine;
  }, [mine, historyFilter]);

  return (
    <div className="space-y-8">
      {/* ========================================================
          1. DONATOR EMERGENCY DASHBOARD HEADER
          (Citizen Emergency Dashboard Architecture)
          ======================================================== */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Donor Profile & Title */}
          <div>
            <div className="flex items-center gap-3">
              {donorPicture ? (
                <img
                  src={donorPicture}
                  alt={donorName}
                  className="h-12 w-12 rounded-full object-cover ring-3 ring-[#ff8c42] shadow-sm"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-100 text-2xl text-[#ff8c42] shadow-xs">
                  🤝
                </span>
              )}
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                    Donator Emergency Dashboard
                  </h1>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    {googleUser ? "Verified Google Account ✓" : "Verified Relief Partner ✓"}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Welcome, {donorName} ({donorEmail}). Direct aid fund tracking, transparent expenditures, and emergency supplies dispatch.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Emergency Pool Status & Quick Action Selector */}
          <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3.5 shadow-2xs flex flex-col gap-2 w-full lg:w-auto lg:min-w-[290px] max-w-full">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ff8c42] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#ff8c42]" />
                </span>
                <span>Active Relief Pool:</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-[#ff8c42]">
                LKR 28,500,000 Matched
              </span>
            </div>

            {/* Campaign Quick-Preset Selector */}
            <div className="flex items-center gap-2">
              <select
                value={selectedFocusCampaign}
                onChange={(e) => setSelectedFocusCampaign(e.target.value)}
                className="flex-1 rounded-xl bg-white border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#ff8c42] truncate"
              >
                <option value="all">📍 All Disaster Relief Campaigns</option>
                {activeCampaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    📍 {c.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  const target = activeCampaigns.find((c) => String(c.id) === selectedFocusCampaign) || activeCampaigns[0];
                  handleOpenPaymentGateway(target, 5000);
                }}
                className="rounded-xl px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer shrink-0 shadow-xs"
                title="Open Sandbox Payment Gateway"
              >
                Donate LKR 💳
              </button>
            </div>

            <div className="text-[10px] text-slate-500 truncate flex items-center justify-between">
              <span>Auditing: <strong>Central Bank & DMC</strong></span>
              <span>Currency: <strong className="text-emerald-700">LKR (Rs.)</strong></span>
            </div>
          </div>
        </div>

        {/* Quick Metrics Cards in LKR */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3.5 shadow-2xs hover:shadow-xs transition">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Accepted Aid (LKR)
            </span>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-0.5 tabular-nums">
              {fmtLKR(totalAcceptedLKR)}
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Verified financial aid deployed
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3.5 shadow-2xs hover:shadow-xs transition">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Contributions Logged
            </span>
            <div className="text-xl sm:text-2xl font-black text-blue-600 mt-0.5 tabular-nums">
              {totalDonationsCount}
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Money & In-Kind relief vouchers
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3.5 shadow-2xs hover:shadow-xs transition">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Active Appeals
            </span>
            <div className="text-xl sm:text-2xl font-black tabular-nums mt-0.5" style={{ color: "#ff8c42" }}>
              {activeCampaignsCount}
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Open emergency appeals in Sri Lanka
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3.5 shadow-2xs hover:shadow-xs transition">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Total Disbursed (LKR)
            </span>
            <div className="text-xl sm:text-2xl font-black text-purple-600 mt-0.5 tabular-nums">
              {fmtLKR(totalSpentAcrossCampaignsLKR)}
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Publicly audited field expenses
            </p>
          </div>
        </div>
      </section>

      {/* Notifications / Alerts */}
      {msg && (
        <Alert tone={msg.tone === "green" ? "blue" : msg.tone === "red" ? "red" : "blue"}>
          {msg.text}
        </Alert>
      )}

      {/* ========================================================
          2. SEPARATE DONATION CHANNELS: TABS & DEDICATED SECTIONS
          (Money Donation vs Material Donation wena wenama)
          ======================================================== */}
      <section className="space-y-6">
        {/* Navigation Tabs Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Emergency Relief Donation Desks
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Choose your contribution method: Direct LKR financial contribution or essential material relief goods.
            </p>
          </div>

          {/* Tab Selector */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-2xl border border-slate-200/80 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition ${
                activeTab === "all"
                  ? "bg-white text-slate-900 shadow-xs border border-slate-200/80"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🌟 All Operations
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("money")}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 ${
                activeTab === "money"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-700 hover:text-emerald-700 hover:bg-emerald-50"
              }`}
            >
              <span>💵</span>
              <span>Money Donation (LKR)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("material")}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 ${
                activeTab === "material"
                  ? "bg-[#ff8c42] text-white shadow-xs"
                  : "text-slate-700 hover:text-orange-700 hover:bg-orange-50"
              }`}
            >
              <span>📦</span>
              <span>Material Goods</span>
            </button>
          </div>
        </div>

        {/* TWO DEDICATED SIDE-BY-SIDE CARDS: MONEY vs MATERIAL */}
        {(activeTab === "all" || activeTab === "money" || activeTab === "material") && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* ---------------- CARD 1: MONEY DONATION (LKR) ---------------- */}
            {(activeTab === "all" || activeTab === "money") && (
              <div className="rounded-3xl border-2 border-emerald-500/20 bg-gradient-to-b from-emerald-50/40 via-white to-white p-6 sm:p-7 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-2xl text-emerald-700 shadow-2xs">
                        💵
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-black text-slate-900">
                            Money Relief Donation
                          </h3>
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                            LKR Currency
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Direct online financial contribution via Demo Sandbox Payment Gateway
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Form Controls */}
                  <div className="mt-5 space-y-4">
                    {/* Target Campaign */}
                    <Field label="Allocate to Disaster Campaign">
                      <select
                        className={inputCls}
                        value={moneyForm.campaignId}
                        onChange={(e) => setMoneyForm({ ...moneyForm, campaignId: e.target.value })}
                      >
                        {activeCampaigns.map((c) => (
                          <option key={c.id} value={c.id}>
                            📍 {c.name}
                          </option>
                        ))}
                      </select>
                    </Field>

                    {/* Sector Designation */}
                    <Field label="Relief Sector Designation">
                      <select
                        className={inputCls}
                        value={moneyForm.category}
                        onChange={(e) => setMoneyForm({ ...moneyForm, category: e.target.value })}
                      >
                        <option value="general">{CATEGORY_ICONS.general} General Rapid Disaster Pool</option>
                        <option value="food">{CATEGORY_ICONS.food} Flood Food Rations & Community Kitchens</option>
                        <option value="water">{CATEGORY_ICONS.water} Clean Potable Drinking Water Bowsers</option>
                        <option value="medical">{CATEGORY_ICONS.medical} 1990 EMT Ambulance & Medical First-Aid</option>
                        <option value="shelter">{CATEGORY_ICONS.shelter} Emergency Evacuation Shelter & Bedding</option>
                        <option value="logistics">{CATEGORY_ICONS.logistics} Search, Rescue Boats & Excavator Logistics</option>
                      </select>
                    </Field>

                    {/* Amount Input in LKR */}
                    <Field label="Contribution Amount (Sri Lankan Rupees - LKR)">
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-500">
                          LKR
                        </span>
                        <input
                          className={`${inputCls} pl-12 text-base font-extrabold text-slate-900 tabular-nums`}
                          type="number"
                          min={100}
                          step={100}
                          placeholder="5000"
                          value={moneyForm.amount}
                          onChange={(e) => setMoneyForm({ ...moneyForm, amount: e.target.value })}
                          required
                        />
                      </div>
                    </Field>

                    {/* Preset LKR Chips */}
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                        Quick LKR Presets:
                      </span>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {PRESET_LKR_AMOUNTS.map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setMoneyForm({ ...moneyForm, amount: String(val) })}
                            className={`py-1.5 px-2 text-center text-xs font-extrabold rounded-xl border transition ${
                              moneyForm.amount === String(val)
                                ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                                : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50"
                            }`}
                          >
                            Rs. {val >= 1000 ? `${val / 1000}k` : val}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Impact preview pill */}
                    <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-3 text-xs text-emerald-900 flex items-center gap-2">
                      <span className="text-lg shrink-0">🎯</span>
                      <span>
                        Your donation of <strong>{fmtLKR(Number(moneyForm.amount) || 0)}</strong> directly funds emergency food rations & potable water supplies for disaster victims.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Gateway Trigger Button */}
                <div className="mt-6 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeCampaigns.find((c) => String(c.id) === moneyForm.campaignId) || activeCampaigns[0];
                      handleOpenPaymentGateway(target, Number(moneyForm.amount) || 5000, moneyForm.category);
                    }}
                    className="w-full rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] py-3.5 px-4 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Proceed to Demo Sandbox Payment Gateway (LKR)</span>
                    <span className="text-base">→</span>
                  </button>

                  <div className="mt-3 flex items-center justify-center gap-3 text-[11px] text-slate-400">
                    <span>🔒 256-Bit Sandbox Gateway</span>
                    <span>•</span>
                    <span>Visa / MasterCard / LankaPay</span>
                    <span>•</span>
                    <span>No Real Charges</span>
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- CARD 2: MATERIAL DONATION (GOODS) ---------------- */}
            {(activeTab === "all" || activeTab === "material") && (
              <div className="rounded-3xl border-2 border-orange-500/20 bg-gradient-to-b from-orange-50/40 via-white to-white p-6 sm:p-7 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                <form onSubmit={handleMaterialSubmit} className="flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-100 text-2xl text-[#ff8c42] shadow-2xs">
                          📦
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-black text-slate-900">
                              Material & Relief Goods Donation
                            </h3>
                            <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[10px] font-extrabold text-orange-800">
                              In-Kind Supplies
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            Pledge dry rations, medicine, blankets, hygiene items, or clean water bottles
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Urgent Supplies Quick-Fill Buttons */}
                    <div className="mt-4">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                        Urgent Supplies In Demand (Click to autofill):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {URGENT_RELIEF_ITEMS.map((item, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setMaterialForm({
                                ...materialForm,
                                itemDescription: item.name,
                                unit: item.unit,
                                category: item.cat,
                              });
                            }}
                            className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:bg-orange-50/60 transition truncate max-w-[280px]"
                          >
                            + {item.name.split("(")[0]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Form Controls */}
                    <div className="mt-4 space-y-3.5">
                      {/* Item Description */}
                      <Field label="Item Description & Specifications">
                        <input
                          className={inputCls}
                          placeholder="e.g. 100x Family Dry Ration Packs (Rice, Dhal, Canned Fish, Biscuits)"
                          value={materialForm.itemDescription}
                          onChange={(e) => setMaterialForm({ ...materialForm, itemDescription: e.target.value })}
                          required
                        />
                      </Field>

                      {/* Quantity and Unit */}
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Quantity / Amount">
                          <input
                            className={inputCls}
                            type="number"
                            min={1}
                            placeholder="25"
                            value={materialForm.itemQuantity}
                            onChange={(e) => setMaterialForm({ ...materialForm, itemQuantity: e.target.value })}
                            required
                          />
                        </Field>
                        <Field label="Packing Unit">
                          <select
                            className={inputCls}
                            value={materialForm.unit}
                            onChange={(e) => setMaterialForm({ ...materialForm, unit: e.target.value })}
                          >
                            <option value="Packs">Packs / Cartons</option>
                            <option value="Boxes">Boxes</option>
                            <option value="Kilograms (kg)">Kilograms (kg)</option>
                            <option value="Liters (L)">Liters (L)</option>
                            <option value="Units">Individual Units</option>
                            <option value="Sets">Medical / Hygiene Sets</option>
                          </select>
                        </Field>
                      </div>

                      {/* Drop-Off Warehouse / Logistics Depot */}
                      <Field label="Drop-off Warehouse / Collection Hub">
                        <select
                          className={inputCls}
                          value={materialForm.warehouse}
                          onChange={(e) => setMaterialForm({ ...materialForm, warehouse: e.target.value })}
                        >
                          {SRI_LANKA_WAREHOUSES.map((w, i) => (
                            <option key={i} value={w}>
                              📍 {w}
                            </option>
                          ))}
                        </select>
                      </Field>

                      {/* Contact Phone */}
                      <Field label="Contact Phone for Dispatch Coordination">
                        <input
                          className={inputCls}
                          placeholder="077 123 4567 / 071 987 6543"
                          value={materialForm.donorPhone}
                          onChange={(e) => setMaterialForm({ ...materialForm, donorPhone: e.target.value })}
                        />
                      </Field>
                    </div>
                  </div>

                  {/* Submit Material Donation */}
                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <button
                      type="submit"
                      disabled={materialSubmitting}
                      className="w-full rounded-2xl bg-[#ff8c42] hover:bg-[#e67329] active:scale-[0.99] py-3.5 px-4 text-sm font-bold text-white shadow-md shadow-orange-500/20 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <span>{materialSubmitting ? "Generating Consignment Voucher…" : "Log Material Relief Consignment Voucher"}</span>
                      <span className="text-base">→</span>
                    </button>

                    <div className="mt-3 flex items-center justify-center gap-3 text-[11px] text-slate-400">
                      <span>🏷️ Instant Barcode Voucher</span>
                      <span>•</span>
                      <span>DMC Warehouse Receipt</span>
                      <span>•</span>
                      <span>Field Tracked</span>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ========================================================
          3. MY DONATIONS HISTORY LEDGER (LKR CURRENCY & FILTERS)
          ======================================================== */}
      <Card
        title="My Contribution History"
        subtitle="Complete verified ledger of your monetary (LKR) and in-kind relief donations."
        accent="purple"
        actions={
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setHistoryFilter("all")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition ${
                historyFilter === "all" ? "bg-white text-slate-900 shadow-2xs font-bold" : "text-slate-500"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setHistoryFilter("monetary")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition ${
                historyFilter === "monetary" ? "bg-white text-emerald-700 shadow-2xs font-bold" : "text-slate-500"
              }`}
            >
              💵 Money (LKR)
            </button>
            <button
              type="button"
              onClick={() => setHistoryFilter("material")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition ${
                historyFilter === "material" ? "bg-white text-orange-700 shadow-2xs font-bold" : "text-slate-500"
              }`}
            >
              📦 Material Goods
            </button>
          </div>
        }
      >
        {!filteredDonations || filteredDonations.length === 0 ? (
          <Empty icon="🎁">
            No donations recorded under this category. Make a financial contribution or donate material goods above to generate official tax-audited receipts.
          </Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Contribution Details (LKR / Supplies)</th>
                  <th className="py-2.5 px-3">Sector</th>
                  <th className="py-2.5 px-3">Date & Time</th>
                  <th className="py-2.5 px-3">Verification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDonations.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-2.5 px-3">
                      {d.kind === "monetary" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          💵 LKR Cash
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-2 py-0.5 text-[10px] font-bold text-orange-800">
                          📦 Material
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      {d.kind === "monetary" ? (
                        <span className="font-mono text-emerald-700 text-sm">
                          {fmtLKR(d.amount)}
                        </span>
                      ) : (
                        <span>
                          {d.itemQuantity ? `${d.itemQuantity} × ` : ""}{d.itemDescription}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 capitalize">
                      <span className="inline-flex items-center gap-1">
                        <span>{CATEGORY_ICONS[d.category] || "📦"}</span>
                        <span>{d.category}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">{fmtAgo(d.createdAt)}</td>
                    <td className="py-2.5 px-3">
                      <Badge tone={d.reviewStatus === "accepted" ? "green" : d.reviewStatus === "rejected" ? "red" : "amber"}>
                        {d.reviewStatus === "accepted" ? "Verified & Dispatched ✓" : d.reviewStatus.replace("_", " ")}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ========================================================
          5. DEMO SANDBOX PAYMENT GATEWAY MODAL (LKR CURRENCY)
          ======================================================== */}
      {gatewayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh]">
            {/* Gateway Official Header */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-500/20 text-emerald-400 font-bold text-xs border border-emerald-400/30">
                      🔒
                    </span>
                    <h3 className="text-base font-bold tracking-tight text-white">
                      SL-DMS Central Payment Gateway
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                      Demo Sandbox Mode
                    </span>
                    <span className="text-[11px] text-slate-300">
                      • 256-Bit SSL Encrypted
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setGatewayModalOpen(false)}
                  className="rounded-full p-1.5 text-slate-400 hover:text-white hover:bg-slate-700/60 transition cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Transaction Order Summary Pill */}
              <div className="mt-4 rounded-2xl bg-white/10 backdrop-blur-md p-3 border border-white/10 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-300 block">
                    Beneficiary & Campaign:
                  </span>
                  <span className="text-xs font-bold text-white truncate max-w-[260px] block">
                    {gatewayCampaign?.name || "Sri Lanka Disaster Relief Pool"}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-300 block">
                    Total Amount:
                  </span>
                  <span className="text-lg font-black font-mono text-emerald-400">
                    {fmtLKR(gatewayAmountLkr)}
                  </span>
                </div>
              </div>
            </div>

            {/* Gateway Body */}
            <div className="p-6 overflow-y-auto space-y-5">
              {/* Step 1: Payment Method & Details */}
              {gatewayStep === "form" && (
                <form onSubmit={handleAuthorizeCard} className="space-y-4">
                  {/* Payment Method Selector Tabs */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                      Select Payment Method:
                    </label>
                    <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("card")}
                        className={`py-2 text-xs font-bold rounded-lg transition ${
                          paymentMethod === "card"
                            ? "bg-white text-slate-900 shadow-2xs border border-slate-200"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        💳 Card (Visa/MC)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("bank")}
                        className={`py-2 text-xs font-bold rounded-lg transition ${
                          paymentMethod === "bank"
                            ? "bg-white text-slate-900 shadow-2xs border border-slate-200"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        🏦 LankaPay Bank
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("wallet")}
                        className={`py-2 text-xs font-bold rounded-lg transition ${
                          paymentMethod === "wallet"
                            ? "bg-white text-slate-900 shadow-2xs border border-slate-200"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        📱 eZ Cash / QR
                      </button>
                    </div>
                  </div>

                  {paymentMethod === "card" && (
                    <div className="space-y-3 pt-1">
                      {/* Autofill Demo Card Button */}
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-600">Card Credentials:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setCardDetails({
                              number: "4111 2222 3333 4444",
                              name: donorName,
                              expiry: "12/28",
                              cvv: "321",
                            });
                          }}
                          className="text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-200 transition cursor-pointer"
                        >
                          ⚡ Auto-Fill Demo Card
                        </button>
                      </div>

                      {/* Card Number */}
                      <Field label="Card Number">
                        <div className="relative">
                          <input
                            className={`${inputCls} font-mono`}
                            placeholder="4111 2222 3333 4444"
                            value={cardDetails.number}
                            onChange={(e) => setCardDetails({ ...cardDetails, number: e.target.value })}
                            required
                          />
                          <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">
                            VISA / MC
                          </span>
                        </div>
                      </Field>

                      {/* Cardholder Name */}
                      <Field label="Cardholder Name">
                        <input
                          className={inputCls}
                          placeholder="e.g. Sacheera Nimesh"
                          value={cardDetails.name}
                          onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
                          required
                        />
                      </Field>

                      {/* Expiry and CVV */}
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Expiry Date (MM/YY)">
                          <input
                            className={`${inputCls} font-mono`}
                            placeholder="12/28"
                            value={cardDetails.expiry}
                            onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                            required
                          />
                        </Field>
                        <Field label="Security Code (CVV)">
                          <input
                            className={`${inputCls} font-mono`}
                            type="password"
                            maxLength={4}
                            placeholder="321"
                            value={cardDetails.cvv}
                            onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value })}
                            required
                          />
                        </Field>
                      </div>
                    </div>
                  )}

                  {paymentMethod === "bank" && (
                    <div className="space-y-3 pt-1">
                      <Field label="Select Sri Lankan Bank">
                        <select className={inputCls}>
                          <option>Commercial Bank of Ceylon (COMBANK)</option>
                          <option>Sampath Bank PLC (Vishwa)</option>
                          <option>Bank of Ceylon (BOC Smart)</option>
                          <option>Hatton National Bank (HNB)</option>
                          <option>People&apos;s Bank</option>
                          <option>Seylan Bank PLC</option>
                        </select>
                      </Field>
                      <Field label="Bank Account / User ID">
                        <input className={inputCls} defaultValue="8001294829" />
                      </Field>
                    </div>
                  )}

                  {paymentMethod === "wallet" && (
                    <div className="space-y-3 pt-1 text-center py-4">
                      <div className="mx-auto w-32 h-32 bg-slate-100 rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center">
                        <span className="text-3xl">📱</span>
                        <span className="text-[10px] font-bold text-slate-500 mt-1">LankaQR Scan</span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Scan with Dialog eZ Cash, Mobitel mCash, or FriMi to complete payment of <strong>{fmtLKR(gatewayAmountLkr)}</strong>
                      </p>
                    </div>
                  )}

                  {/* Sandbox Safety Notice */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-center gap-2">
                    <span className="text-base shrink-0">🛡️</span>
                    <span>
                      <strong>Safe Simulation:</strong> This sandbox gateway runs a mock authorization. No real charges or deductions will take place.
                    </span>
                  </div>

                  {/* Submit Button */}
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setGatewayModalOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="success"
                      loading={isAuthorizing}
                    >
                      {isAuthorizing ? "Connecting Gateway…" : `Authorize ${fmtLKR(gatewayAmountLkr)} →`}
                    </Button>
                  </div>
                </form>
              )}

              {/* Step 2: 3D Secure / Bank OTP Verification Simulation */}
              {gatewayStep === "otp" && (
                <div className="space-y-4 py-2">
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-center">
                    <span className="text-3xl block mb-2">📲</span>
                    <h4 className="text-sm font-bold text-slate-900">
                      LankaPay 3D Secure ACS Verification
                    </h4>
                    <p className="text-xs text-slate-600 mt-1">
                      A simulated One-Time Password (OTP) has been sent to your registered mobile ending in <strong>••• 4567</strong>.
                    </p>
                    <div className="mt-2.5 inline-block bg-white rounded-lg border border-blue-200 px-3 py-1 font-mono text-xs font-bold text-blue-700">
                      Demo Test OTP: 849204
                    </div>
                  </div>

                  <Field label="Enter 6-Digit SMS OTP">
                    <div className="flex items-center gap-2">
                      <input
                        className={`${inputCls} font-mono text-center text-lg tracking-widest font-black text-slate-900`}
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setOtpInput("849204")}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-xs font-bold rounded-xl text-slate-700 shrink-0 cursor-pointer"
                      >
                        Auto-Fill
                      </button>
                    </div>
                  </Field>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                    <span>Expires in: 01:54</span>
                    <button type="button" className="text-emerald-700 hover:underline font-bold">
                      Resend OTP (Demo)
                    </button>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setGatewayStep("form")}
                    >
                      Back
                    </Button>
                    <Button
                      type="button"
                      variant="success"
                      loading={isAuthorizing}
                      onClick={handleConfirmOtp}
                    >
                      {isAuthorizing ? "Validating OTP & Capturing…" : "Confirm Payment & Donate →"}
                    </Button>
                  </div>
                </div>
              )}

              {/* Step 3: Payment Success & Official Receipt */}
              {gatewayStep === "success" && (
                <div className="space-y-5 text-center py-2">
                  <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-3xl text-emerald-600 shadow-md ring-8 ring-emerald-50">
                    ✓
                  </div>

                  <div>
                    <h4 className="text-xl font-black text-slate-900">
                      Payment Authorized Successfully!
                    </h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Your emergency relief contribution has been captured and routed directly to the field operations pool.
                    </p>
                  </div>

                  {/* Official Digital Voucher Details */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-200/80 pb-2">
                      <span className="text-slate-500">Transaction Reference:</span>
                      <span className="font-mono font-bold text-slate-900">{lastTxnRef}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200/80 pb-2">
                      <span className="text-slate-500">Amount Donated:</span>
                      <span className="font-mono font-black text-emerald-600 text-sm">
                        {fmtLKR(gatewayAmountLkr)}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200/80 pb-2">
                      <span className="text-slate-500">Campaign Allocated:</span>
                      <span className="font-semibold text-slate-800 text-right truncate max-w-[200px]">
                        {gatewayCampaign?.name}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200/80 pb-2">
                      <span className="text-slate-500">Donor Name:</span>
                      <span className="font-semibold text-slate-800">{donorName}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-slate-500">Gateway Status:</span>
                      <span className="font-bold text-emerald-700">APPROVED · 100% Tax Deductible</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-2">
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => setGatewayModalOpen(false)}
                    >
                      Return to Dashboard
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          6. MATERIAL RELIEF VOUCHER MODAL
          ======================================================== */}
      {materialSuccessVoucher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-orange-100 text-3xl text-[#ff8c42] shadow-md ring-8 ring-orange-50">
              📦
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900">
                Material Relief Voucher Issued!
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Your in-kind donation has been recorded in the central logistics repository.
              </p>
            </div>

            {/* Consignment Voucher Box */}
            <div className="rounded-2xl border border-dashed border-orange-300 bg-orange-50/50 p-4 text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Voucher Code:</span>
                <span className="font-mono font-bold text-orange-800">{materialSuccessVoucher.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Items Pledged:</span>
                <span className="font-bold text-slate-900">
                  {materialSuccessVoucher.qty} {materialSuccessVoucher.unit} × {materialSuccessVoucher.item}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Assigned Depot:</span>
                <span className="font-semibold text-slate-800 text-right truncate max-w-[190px]">
                  {materialSuccessVoucher.warehouse}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-orange-200/60">
                <span className="text-slate-500">Dispatch Status:</span>
                <span className="font-bold text-emerald-700">Awaiting Depot Delivery / Pickup</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              Please present this voucher or code at the collection depot when dropping off relief items.
            </p>

            <Button
              type="button"
              variant="primary"
              className="w-full"
              onClick={() => setMaterialSuccessVoucher(null)}
            >
              Done & Return to Ledger
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
