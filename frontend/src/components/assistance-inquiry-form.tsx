"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useGoogleCitizen } from "@/lib/google-auth";
import GoogleAuthButton from "@/components/google-auth-button";
import { api } from "@/lib/api-client";
import {
  IconWaves,
  IconMountain,
  IconPackage,
  IconDroplet,
  IconHeartPulse,
  IconHome,
  IconTruck,
  IconSiren,
  IconCompass,
  IconLock,
  IconCheckCircle2,
  IconShieldCheck,
  IconAlertTriangle,
  IconArrowRight,
  IconPhone,
  IconMapPin,
} from "./citizen/icons";

export interface InquiryItem {
  id: number | string;
  referenceCode: string;
  title: string;
  category: string;
  status: string;
  priorityScore: number | null;
  createdAt: string;
  locationText: string;
  peopleAffected: number;
  selfReportedUrgency?: number;
  description?: string;
  feedbackRating?: number | null;
  feedbackComment?: string | null;
  isLocal?: boolean;
}

export const INQUIRY_CATEGORIES = [
  { id: "flood", label: "Flood Evacuation", desc: "Rising water, boat rescue", icon: IconWaves, color: "text-blue-600" },
  { id: "landslide", label: "Landslide Danger", desc: "Hillside cracks, slope slips", icon: IconMountain, color: "text-amber-600" },
  { id: "food", label: "Food Rations", desc: "Dry food packs, cooked meals", icon: IconPackage, color: "text-purple-600" },
  { id: "water", label: "Drinking Water", desc: "Clean bottled water, purification", icon: IconDroplet, color: "text-cyan-600" },
  { id: "medicine", label: "Medical / Ambulance", desc: "Suwa Seriya 1990, insulin, first aid", icon: IconHeartPulse, color: "text-emerald-600" },
  { id: "shelter", label: "Temporary Shelter", desc: "Safe assembly centres & bedding", icon: IconHome, color: "text-indigo-600" },
  { id: "transport", label: "Safe Transport", desc: "Evacuation from inundated lowlands", icon: IconTruck, color: "text-sky-600" },
  { id: "rescue", label: "Immediate Rescue", desc: "Trapped individuals in life danger", icon: IconSiren, color: "text-rose-600" },
];

export const SRI_LANKA_DISTRICTS = [
  { name: "Ratnapura (Coordination Hub)", lat: 6.6828, lng: 80.3992 },
  { name: "Colombo (DMC HQ)", lat: 6.9271, lng: 79.8612 },
  { name: "Kalutara (Lowlands)", lat: 6.5854, lng: 79.9607 },
  { name: "Kegalle (Landslide Zone)", lat: 7.2513, lng: 80.3464 },
  { name: "Kandy (Central Highlands)", lat: 7.2906, lng: 80.6337 },
  { name: "Galle (Southern Coast)", lat: 6.0535, lng: 80.221 },
  { name: "Matara (Nilwala Basin)", lat: 5.9549, lng: 80.555 },
  { name: "Gampaha (Kelani Basin)", lat: 7.084, lng: 79.993 },
  { name: "Badulla (Eastern Slopes)", lat: 6.9934, lng: 81.055 },
  { name: "Kurunegala", lat: 7.4863, lng: 80.3623 },
  { name: "Anuradhapura", lat: 8.3114, lng: 80.4037 },
  { name: "Trincomalee", lat: 8.5874, lng: 81.2152 },
  { name: "Jaffna", lat: 9.6615, lng: 80.0255 },
  { name: "Matale", lat: 7.4675, lng: 80.6234 },
  { name: "Nuwara Eliya", lat: 6.9497, lng: 80.7891 },
  { name: "Hambantota", lat: 6.1429, lng: 81.1212 },
  { name: "Kilinochchi", lat: 9.3803, lng: 80.377 },
  { name: "Mannar", lat: 8.981, lng: 79.9044 },
  { name: "Vavuniya", lat: 8.7542, lng: 80.4982 },
  { name: "Mullaitivu", lat: 9.2671, lng: 80.8142 },
  { name: "Batticaloa", lat: 7.731, lng: 81.6747 },
  { name: "Ampara", lat: 7.2912, lng: 81.6724 },
  { name: "Puttalam", lat: 8.0408, lng: 79.8394 },
  { name: "Polonnaruwa", lat: 7.9403, lng: 81.0188 },
  { name: "Monaragala", lat: 6.8728, lng: 81.3507 },
];

interface AssistanceInquiryFormProps {
  onSuccess?: (ticket: InquiryItem) => void;
  className?: string;
}

export default function AssistanceInquiryForm({
  onSuccess,
  className = "",
}: AssistanceInquiryFormProps) {
  const { user: citizenUser, logout } = useGoogleCitizen();

  // Form Fields State
  const [formCategory, setFormCategory] = useState("flood");
  const [formTitle, setFormTitle] = useState("");
  const [formDistrict, setFormDistrict] = useState("Ratnapura");
  const [formPhone, setFormPhone] = useState("+94 ");
  const [formLocationText, setFormLocationText] = useState("");
  const [formPeople, setFormPeople] = useState("2");
  const [formUrgency, setFormUrgency] = useState("4");
  const [formVulnerable, setFormVulnerable] = useState(false);
  const [formMedical, setFormMedical] = useState(false);
  const [formDescription, setFormDescription] = useState("");

  // Control State
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<InquiryItem | null>(null);

  // Live Location Coords
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 6.6828,
    lng: 80.3992,
  });

  // Load cached or live location
  useEffect(() => {
    try {
      const savedLat = localStorage.getItem("hcm_live_lat");
      const savedLng = localStorage.getItem("hcm_live_lng");
      if (savedLat && savedLng) {
        setCoords({ lat: Number(savedLat), lng: Number(savedLng) });
      }
    } catch {}
  }, []);

  function handleDetectGps() {
    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          });
        },
        () => {
          alert("Could not access device GPS. Please select your district from the dropdown.");
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!citizenUser) {
      setFormError("You must be signed in with Google to submit an official assistance inquiry.");
      return;
    }

    if (!formTitle.trim()) {
      setFormError("Please enter a summary title of your urgent assistance situation.");
      return;
    }

    if (!formPhone.trim() || formPhone.trim() === "+94") {
      setFormError("Please provide a valid contact telephone number for emergency SMS dispatch.");
      return;
    }

    setFormBusy(true);
    setFormError(null);

    const cleanDistrict = formDistrict.split(" ")[0].replace(/[^a-zA-Z]/g, "");
    const fallbackRefCode = `REQ-${cleanDistrict.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const fullLoc = formLocationText.trim()
      ? `${formLocationText.trim()}, ${formDistrict}`
      : `${formDistrict}, Sri Lanka`;

    const requesterName = citizenUser.fullName;
    const descText = formDescription.trim()
      ? `${formDescription.trim()} (Contact: ${formPhone.trim()})`
      : `Urgent ${formCategory} assistance requested by ${requesterName}. Contact: ${formPhone.trim()}.`;

    let savedId: number | string = `local-${Date.now()}`;
    let savedRef = fallbackRefCode;
    let savedPriority = Number(formUrgency) * 18 + (formMedical ? 10 : 0);
    let savedToDb = false;

    try {
      const dbRes = await api<{ id?: number; Id?: number; referenceCode?: string; ReferenceCode?: string; priorityScore?: number | null; PriorityScore?: number | null }>("/api/requests", {
        method: "POST",
        json: {
          category: formCategory,
          title: formTitle.trim(),
          description: descText,
          peopleAffected: Number(formPeople) || 1,
          selfReportedUrgency: Number(formUrgency) || 3,
          locationText: fullLoc,
          lat: coords.lat,
          lng: coords.lng,
          hasVulnerablePersons: formVulnerable,
          medicalEmergency: formMedical,
          requesterName,
          requesterEmail: citizenUser.email,
          phone: formPhone.trim(),
        },
      });
      if (dbRes) {
        savedId = dbRes.id ?? dbRes.Id ?? savedId;
        savedRef = dbRes.referenceCode ?? dbRes.ReferenceCode ?? savedRef;
        savedPriority = dbRes.priorityScore ?? dbRes.PriorityScore ?? savedPriority;
        savedToDb = true;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit inquiry to server.";
      setFormError(`Could not dispatch inquiry to database: ${msg}`);
      setFormBusy(false);
      return;
    }

    const newTicket: InquiryItem = {
      id: savedId,
      referenceCode: savedRef,
      title: formTitle.trim(),
      category: formCategory,
      status: "submitted",
      priorityScore: savedPriority,
      createdAt: new Date().toISOString(),
      locationText: fullLoc,
      peopleAffected: Number(formPeople) || 1,
      selfReportedUrgency: Number(formUrgency),
      description: descText,
      isLocal: !savedToDb,
    };

    // Save to localStorage for instant citizen dashboard tracking (isolated to current user)
    try {
      const uEmail = citizenUser?.email?.toLowerCase().trim();
      const storageKey = uEmail ? `sl_dms_user_inquiries_${uEmail}` : "sl_dms_user_inquiries";
      const existing = localStorage.getItem(storageKey);
      const list: InquiryItem[] = existing ? JSON.parse(existing) : [];
      list.unshift(newTicket);
      localStorage.setItem(storageKey, JSON.stringify(list));
      window.dispatchEvent(new CustomEvent("user-inquiries-changed", { detail: newTicket }));
    } catch {}

    setSubmittedTicket(newTicket);
    setFormBusy(false);

    if (onSuccess) {
      onSuccess(newTicket);
    }

    // Reset form fields
    setFormTitle("");
    setFormDescription("");
    setFormLocationText("");
  }

  // ── Success State View ──
  if (submittedTicket) {
    return (
      <div className={`text-center py-6 animate-fade-in ${className}`}>
        <div className="h-16 w-16 mx-auto rounded-full bg-emerald-50 text-emerald-600 grid place-items-center shadow-xs">
          <IconCheckCircle2 className="h-10 w-10 text-emerald-600" />
        </div>
        <span className="mt-4 inline-block rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
          Broadcast to All Registered Emergency Volunteers
        </span>
        <h3 className="mt-2 text-2xl font-extrabold text-[#172033]">
          Assistance Inquiry Dispatched
        </h3>
        <p className="mt-1 font-mono font-bold text-[#F97316] text-sm sm:text-base">
          Reference Code: #{submittedTicket.referenceCode}
        </p>

        <div className="my-5 p-4 rounded-2xl bg-[#F5F7FA] border border-[#E2E8F0] text-left text-xs text-[#172033] space-y-2 max-w-md mx-auto">
          <p>
            <strong className="text-slate-600">Summary:</strong> {submittedTicket.title}
          </p>
          <p>
            <strong className="text-slate-600">Location:</strong> {submittedTicket.locationText}
          </p>
          <p>
            <strong className="text-slate-600">People Affected:</strong> {submittedTicket.peopleAffected} ·{" "}
            <strong className="text-slate-600">Urgency:</strong> Level {submittedTicket.selfReportedUrgency}/5
          </p>
          <p className="text-[11px] text-emerald-700 font-medium pt-2 border-t border-slate-200">
            Saved to the national database and routed immediately to every registered volunteer&apos;s First-Responder Dashboard.
          </p>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/portal?tab=requests"
            className="rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#ea580c] inline-flex items-center justify-center gap-1.5 bg-[#F97316]"
          >
            <span>Track in Requests Dashboard</span>
            <IconArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/volunteer"
            className="rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-5 py-2.5 text-xs font-bold text-emerald-800 transition inline-flex items-center justify-center gap-1.5"
          >
            <span>Volunteer First-Responder Feed</span>
            <IconArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setSubmittedTicket(null)}
            className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-5 py-2.5 text-xs font-bold text-[#172033] transition"
          >
            Submit Another Inquiry
          </button>
        </div>
      </div>
    );
  }

  // ── Authentication Gate: When NOT logged in, show login prompt ONLY ──
  if (!citizenUser) {
    return (
      <div className={`text-center py-6 animate-fade-in ${className}`}>
        <div className="h-14 w-14 mx-auto rounded-2xl bg-orange-50 border border-orange-200 text-[#F97316] grid place-items-center shadow-xs">
          <IconLock className="h-7 w-7 text-[#F97316]" />
        </div>

        <span className="mt-4 inline-block rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
          Citizen Verification Required
        </span>

        <h3 className="mt-2 text-2xl font-extrabold text-[#172033]">
          Sign In to Submit Assistance Inquiry
        </h3>

        <p className="mt-2 text-xs sm:text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">
          To ensure verified identity, prevent duplicate submissions, and allow emergency responders (DMC and 1990 Suwa Seriya) to locate you accurately, please authenticate first.
        </p>

        <div className="my-5 p-4 rounded-2xl bg-[#F5F7FA] border border-[#E2E8F0] text-left text-xs text-slate-700 space-y-2 max-w-md mx-auto">
          <div className="flex items-center gap-2 font-semibold text-[#172033]">
            <IconCheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Unlocks official Assistance Inquiry Form</span>
          </div>
          <div className="flex items-center gap-2 text-[#64748B]">
            <IconCheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Priority triage with National Disaster Operations Desk</span>
          </div>
          <div className="flex items-center gap-2 text-[#64748B]">
            <IconCheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Real-time dispatch and arrival tracking in your dashboard</span>
          </div>
        </div>

        {/* Google Sign-In Button */}
        <div className="mt-5 max-w-md mx-auto">
          <GoogleAuthButton
            label="Sign in with Google to Continue"
            stayOnPage={true}
            className="py-2.5 shadow-xs"
          />
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-[#64748B]">
          <span>In immediate life danger without sign-in? </span>
          <a href="tel:119" className="font-bold text-[#DC2626] hover:underline">Call 119</a>
          <span> or </span>
          <a href="tel:1990" className="font-bold text-emerald-700 hover:underline">1990 Ambulance</a>
        </div>
      </div>
    );
  }

  // ── Authorized User View: Full Assistance Inquiry Form ──
  return (
    <div className={`space-y-4 animate-fade-in ${className}`}>
      {/* ── User Header (Verified Account) ── */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          {citizenUser.picture ? (
            <img
              src={citizenUser.picture}
              alt={citizenUser.fullName}
              className="h-9 w-9 rounded-full object-cover ring-2 ring-[#F97316]"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="h-9 w-9 rounded-full bg-[#14243B] text-white flex items-center justify-center font-bold text-xs">
              {citizenUser.fullName.charAt(0)}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#172033] text-xs">{citizenUser.fullName}</span>
              <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                <IconShieldCheck className="h-3 w-3" />
                <span>Verified Citizen</span>
              </span>
            </div>
            <p className="text-[11px] text-[#64748B] font-mono">{citizenUser.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="text-xs font-semibold text-slate-400 hover:text-rose-600 transition underline cursor-pointer"
        >
          Sign Out
        </button>
      </div>

      {/* ── Form Title & Dispatch Badge ── */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <span className="inline-block rounded-md bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F97316]">
            National Disaster Operations
          </span>
          <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#172033] tracking-tight">
            Assistance Inquiry Form
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Submit emergency requests for immediate boat extraction, medical ambulance, shelter, or food relief.
          </p>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full font-bold">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>24/7 Dispatch Desk</span>
        </span>
      </div>

      {formError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-[#DC2626] font-semibold flex items-center gap-2">
          <IconAlertTriangle className="h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* ── Form Inputs ── */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Category Selector (SVG Icons - No Emojis) */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-2">
            What Assistance Do You Need? *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {INQUIRY_CATEGORIES.map((c) => {
              const IconComp = c.icon;
              const isSelected = formCategory === c.id;

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFormCategory(c.id)}
                  className={`p-3 rounded-xl border text-left text-xs transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? "border-[#F97316] bg-orange-50/70 text-[#172033] font-bold shadow-2xs ring-1 ring-[#F97316]"
                      : "border-slate-200 bg-white hover:bg-[#F5F7FA] text-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`p-1.5 rounded-lg ${isSelected ? "bg-[#F97316] text-white" : "bg-slate-100 " + c.color}`}>
                      <IconComp className="h-4 w-4" />
                    </span>
                    <span className="font-bold text-xs leading-tight">{c.label}</span>
                  </div>
                  <span className="text-[10px] text-[#64748B] line-clamp-1">{c.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Situation Title */}
        <div>
          <label className="block text-xs font-bold text-[#172033] mb-1">
            Urgent Summary Title *
          </label>
          <input
            type="text"
            required
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            placeholder="e.g. 4 family members trapped on roof due to river flooding"
            className="w-full h-10 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 text-xs text-[#172033] placeholder:text-[#64748B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20 transition"
          />
        </div>

        {/* District & Contact Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1">
              District *
            </label>
            <div className="relative">
              <IconMapPin className="absolute left-3 top-3 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                value={formDistrict}
                onChange={(e) => setFormDistrict(e.target.value)}
                className="w-full h-10 rounded-xl border border-slate-200 bg-[#F5F7FA] pl-9 pr-3 text-xs font-semibold text-[#172033] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20 transition"
              >
                {SRI_LANKA_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name.split(" ")[0]}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1">
              Contact Telephone (for SMS & Dispatch) *
            </label>
            <div className="relative">
              <IconPhone className="absolute left-3 top-3 h-4 w-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                required
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder="+94 77 123 4567"
                className="w-full h-10 rounded-xl border border-slate-200 bg-[#F5F7FA] pl-9 pr-3 text-xs text-[#172033] placeholder:text-[#64748B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20 transition"
              />
            </div>
          </div>
        </div>

        {/* Location Landmark & GPS */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-[#172033]">
              Exact Location Landmark or Address
            </label>
            <button
              type="button"
              onClick={handleDetectGps}
              className="text-xs font-semibold text-[#F97316] hover:underline cursor-pointer flex items-center gap-1.5"
            >
              <IconCompass className="h-3.5 w-3.5 text-[#F97316]" />
              <span>Detect Device GPS</span>
            </button>
          </div>
          <input
            type="text"
            value={formLocationText}
            onChange={(e) => setFormLocationText(e.target.value)}
            placeholder="e.g. Near Kalutara North railway gate, Temple road"
            className="w-full h-10 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 text-xs text-[#172033] placeholder:text-[#64748B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20 transition"
          />
          <p className="mt-1 text-[11px] text-[#64748B] font-mono">
            GPS Coordinates: {coords.lat.toFixed(4)}°N, {coords.lng.toFixed(4)}°E
          </p>
        </div>

        {/* People & Urgency */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1">
              People Affected
            </label>
            <input
              type="number"
              min="1"
              max="250"
              value={formPeople}
              onChange={(e) => setFormPeople(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 text-xs font-bold text-[#172033] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172033] mb-1">
              Urgency Level
            </label>
            <select
              value={formUrgency}
              onChange={(e) => setFormUrgency(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 text-xs font-bold text-[#172033] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20 transition"
            >
              <option value="5">Life Threatening (Immediate Rescue)</option>
              <option value="4">Critical (Within 2-4 Hours)</option>
              <option value="3">High Priority (Within 24 Hours)</option>
              <option value="2">Normal Priority (Within 2-3 Days)</option>
            </select>
          </div>
        </div>

        {/* Priority Checkboxes */}
        <div className="space-y-2 pt-1 text-xs text-slate-700 font-medium">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={formVulnerable}
              onChange={(e) => setFormVulnerable(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#F97316] focus:ring-[#F97316]"
            />
            <span className="text-[#172033]">Includes infants, elderly, pregnant, or disabled persons</span>
          </label>

          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={formMedical}
              onChange={(e) => setFormMedical(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#F97316] focus:ring-[#F97316]"
            />
            <span className="text-[#172033]">Medical emergency (Dispatch immediate 1990 Suwa Seriya ambulance)</span>
          </label>
        </div>

        {/* Detailed Notes */}
        <div>
          <label className="block text-xs font-bold text-[#172033] mb-1">
            Detailed Description (Optional)
          </label>
          <textarea
            rows={2}
            value={formDescription}
            onChange={(e) => setFormDescription(e.target.value)}
            placeholder="Add specific details (e.g. water level rising past first floor, diabetic patient requiring insulin cold chain)..."
            className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] p-3 text-xs text-[#172033] placeholder:text-[#64748B] focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F97316]/20 transition"
          />
        </div>

        <button
          type="submit"
          disabled={formBusy}
          className="w-full h-11 rounded-xl bg-[#F97316] hover:bg-[#ea580c] font-bold text-white text-xs shadow-xs transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {formBusy ? (
            <span>Broadcasting to Emergency Desk…</span>
          ) : (
            <>
              <span>Submit Assistance Inquiry</span>
              <IconArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
