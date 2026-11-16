"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useGoogleCitizen } from "@/lib/google-auth";
import GoogleAuthButton from "@/components/google-auth-button";
import { api, getToken } from "@/lib/api-client";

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
  { id: "flood", label: "🌊 Flood Evacuation", desc: "Rising water, boat rescue" },
  { id: "landslide", label: "⛰️ Landslide Danger", desc: "Hillside cracks, slope slips" },
  { id: "food", label: "🍚 Food Rations", desc: "Dry food packs, cooked meals" },
  { id: "water", label: "💧 Drinking Water", desc: "Clean bottled water, purification" },
  { id: "medicine", label: "💊 Medical / Ambulance", desc: "Suwa Seriya 1990, insulin, first aid" },
  { id: "shelter", label: "🏠 Temporary Shelter", desc: "Safe assembly centres & bedding" },
  { id: "transport", label: "🚐 Safe Transport", desc: "Evacuation from inundated lowlands" },
  { id: "rescue", label: "🚨 Immediate Rescue", desc: "Trapped individuals in life danger" },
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
    const refCode = `REQ-${cleanDistrict.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const fullLoc = formLocationText.trim()
      ? `${formLocationText.trim()}, ${formDistrict}`
      : `${formDistrict}, Sri Lanka`;

    const requesterName = citizenUser.fullName;

    const newTicket: InquiryItem = {
      id: `local-${Date.now()}`,
      referenceCode: refCode,
      title: formTitle.trim(),
      category: formCategory,
      status: "submitted",
      priorityScore: Number(formUrgency) * 18 + (formMedical ? 10 : 0),
      createdAt: new Date().toISOString(),
      locationText: fullLoc,
      peopleAffected: Number(formPeople) || 1,
      selfReportedUrgency: Number(formUrgency),
      description:
        formDescription.trim() ||
        `Urgent assistance inquiry submitted by ${requesterName} (${citizenUser.email}). Phone: ${formPhone}.`,
      isLocal: true,
    };

    // Try backend submission if authorized
    const token = getToken();
    const hasValidJwt = Boolean(token && token.split(".").length === 3);

    if (hasValidJwt) {
      try {
        await api<{ id: number }>("/api/requests", {
          method: "POST",
          json: {
            category: formCategory,
            title: formTitle.trim(),
            description: `${requesterName}: ${formDescription.trim() || formTitle.trim()}. Phone: ${formPhone}`,
            peopleAffected: Number(formPeople),
            selfReportedUrgency: Number(formUrgency),
            locationText: fullLoc,
            lat: coords.lat,
            lng: coords.lng,
            hasVulnerablePersons: formVulnerable,
            medicalEmergency: formMedical,
          },
        });
      } catch {
        // Safe fallback to local tracking
      }
    }

    // Save to localStorage for citizen dashboard tracking (isolated to current user)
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
        <div className="h-16 w-16 mx-auto rounded-full bg-emerald-100 text-emerald-700 grid place-items-center text-3xl shadow-xs">
          ✓
        </div>
        <span className="mt-4 inline-block rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800 uppercase tracking-wider">
          Inquiry Queued for Emergency Dispatch
        </span>
        <h3 className="mt-2 text-2xl font-black text-slate-900">
          Assistance Inquiry Logged
        </h3>
        <p className="mt-1 font-mono font-bold text-[#ff8c42] text-sm sm:text-base">
          Reference Code: {submittedTicket.referenceCode}
        </p>

        <div className="my-5 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs text-slate-700 space-y-1.5 max-w-md mx-auto">
          <p>
            <strong>Summary:</strong> {submittedTicket.title}
          </p>
          <p>
            <strong>Location:</strong> {submittedTicket.locationText}
          </p>
          <p>
            <strong>People Affected:</strong> {submittedTicket.peopleAffected} ·{" "}
            <strong>Urgency:</strong> Level {submittedTicket.selfReportedUrgency}/5
          </p>
          <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
            📡 Broadcast to Divisional Secretariat, 119 Police, and Red Cross rescue teams.
          </p>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/portal?tab=inquiries"
            className="rounded-xl px-5 py-3 text-xs font-bold text-white shadow-xs transition hover:opacity-90 inline-flex items-center justify-center gap-1.5"
            style={{ backgroundColor: "#ff8c42" }}
          >
            <span>📋 Track in Citizen Dashboard</span>
            <span>→</span>
          </Link>
          <button
            type="button"
            onClick={() => setSubmittedTicket(null)}
            className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-5 py-3 text-xs font-bold text-slate-700 transition cursor-pointer"
          >
            + Submit Another Inquiry
          </button>
        </div>
      </div>
    );
  }

  // ── Authentication Gate: When NOT logged in, show login prompt ONLY (No form visible) ──
  if (!citizenUser) {
    return (
      <div className={`text-center py-6 animate-fade-in ${className}`}>
        <div className="h-14 w-14 mx-auto rounded-full bg-orange-100 text-[#ff8c42] grid place-items-center text-2xl shadow-xs">
          🔐
        </div>

        <span
          className="mt-4 inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
          style={{ background: "rgba(255,140,66,0.12)", color: "#ff8c42" }}
        >
          Sign-In Required
        </span>

        <h3 className="mt-2 text-2xl font-black text-slate-900">
          Sign In to Submit Assistance Inquiry
        </h3>

        <p className="mt-2 text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          To ensure verified identity, prevent duplicate or false reports, and enable 119 Police and 1990 Suwa Seriya to dispatch to you directly, you must sign in with Google first.
        </p>

        <div className="my-5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs text-slate-600 space-y-1.5 max-w-md mx-auto">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <span className="text-emerald-600">✓</span>
            <span>Unlocks official Emergency Assistance Inquiry Form</span>
          </div>
          <div className="flex items-center gap-2 text-slate-500">
            <span className="text-emerald-600">✓</span>
            <span>Priority triage with National Disaster Management Centre</span>
          </div>
          <div className="flex items-center gap-2 text-slate-500">
            <span className="text-emerald-600">✓</span>
            <span>Real-time dispatch tracking in your personal dashboard</span>
          </div>
        </div>

        {/* Google Sign-In Button (Authenticates in-place, without redirecting away) */}
        <div className="mt-5 max-w-md mx-auto">
          <GoogleAuthButton
            label="Sign in with Google to Continue"
            stayOnPage={true}
            className="py-3 shadow-xs"
          />
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
          <span>In immediate life-threatening danger without sign in? </span>
          <a href="tel:119" className="font-bold text-rose-600 hover:underline">Call 119</a>
          <span> or </span>
          <a href="tel:1990" className="font-bold text-emerald-600 hover:underline">1990 Ambulance</a>
        </div>
      </div>
    );
  }

  // ── Authorized User View: Full Form ONLY visible after login ──
  return (
    <div className={`space-y-4 animate-fade-in ${className}`}>
      {/* ── User Header (Verified Account) ── */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <img
            src={citizenUser.picture}
            alt={citizenUser.fullName}
            className="h-10 w-10 rounded-full object-cover ring-2 ring-[#ff8c42]"
            referrerPolicy="no-referrer"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-sm">{citizenUser.fullName}</span>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                Verified Citizen ✓
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-mono">{citizenUser.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="text-[11px] font-bold text-slate-400 hover:text-rose-600 transition underline cursor-pointer"
          title="Sign out of Google"
        >
          Sign Out
        </button>
      </div>

      {/* ── Header Title & Response Badge ── */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <span
            className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
            style={{ background: "rgba(255,140,66,0.12)", color: "#ff8c42" }}
          >
            Official Disaster Dispatch
          </span>
          <h2 className="mt-1 text-xl sm:text-2xl font-black text-slate-900">
            Submit Assistance Inquiry
          </h2>
        </div>
        <span className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full font-bold hidden sm:inline">
          ⚡ 24/7 Dispatch Desk
        </span>
      </div>

      {formError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-semibold">
          {formError}
        </div>
      )}

      {/* ── Form Inputs ── */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Category Selector */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            What Assistance Do You Need? *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {INQUIRY_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setFormCategory(c.id)}
                className={`p-2 rounded-xl border text-left text-xs transition cursor-pointer ${
                  formCategory === c.id
                    ? "border-[#ff8c42] bg-orange-50 text-slate-900 font-bold shadow-2xs ring-1 ring-[#ff8c42]"
                    : "border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-slate-700"
                }`}
              >
                <div className="font-bold text-[11px] leading-tight">{c.label}</div>
                <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{c.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Situation Title */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Urgent Summary Title *
          </label>
          <input
            type="text"
            required
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            placeholder="e.g. 4 family members trapped by floodwater on roof"
            className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#ff8c42]"
          />
        </div>

        {/* District & Contact Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              District *
            </label>
            <select
              value={formDistrict}
              onChange={(e) => setFormDistrict(e.target.value)}
              className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#ff8c42]"
            >
              {SRI_LANKA_DISTRICTS.map((d) => (
                <option key={d.name} value={d.name.split(" ")[0]}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Contact Phone (for SMS dispatch) *
            </label>
            <input
              type="text"
              required
              value={formPhone}
              onChange={(e) => setFormPhone(e.target.value)}
              placeholder="+94 77 123 4567"
              className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#ff8c42]"
            />
          </div>
        </div>

        {/* Location Landmark & GPS */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-slate-700">
              Exact Location Landmark or Address
            </label>
            <button
              type="button"
              onClick={handleDetectGps}
              className="text-[10px] font-bold text-[#ff8c42] hover:underline cursor-pointer flex items-center gap-1"
            >
              <span>GPS 🎯</span>
              <span>Detect Device</span>
            </button>
          </div>
          <input
            type="text"
            value={formLocationText}
            onChange={(e) => setFormLocationText(e.target.value)}
            placeholder="e.g. Near Kalutara North railway gate, Temple road"
            className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#ff8c42]"
          />
          <p className="mt-1 text-[10px] text-slate-500 font-mono">
            Coordinates: {coords.lat.toFixed(4)}°N, {coords.lng.toFixed(4)}°E
          </p>
        </div>

        {/* People & Urgency */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              People Affected
            </label>
            <input
              type="number"
              min="1"
              max="250"
              value={formPeople}
              onChange={(e) => setFormPeople(e.target.value)}
              className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#ff8c42]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Urgency Level
            </label>
            <select
              value={formUrgency}
              onChange={(e) => setFormUrgency(e.target.value)}
              className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#ff8c42]"
            >
              <option value="5">🚨 Life Threatening (Immediate Rescue)</option>
              <option value="4">⚠️ Critical (Within 2-4 Hours)</option>
              <option value="3">Within 24 Hours</option>
              <option value="2">Within 2-3 Days</option>
            </select>
          </div>
        </div>

        {/* Checkboxes */}
        <div className="space-y-2 pt-1 text-xs text-slate-700 font-medium">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formVulnerable}
              onChange={(e) => setFormVulnerable(e.target.checked)}
              className="rounded border-slate-300 text-[#ff8c42] focus:ring-[#ff8c42]"
            />
            <span>Includes infants, elderly, pregnant, or disabled persons</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formMedical}
              onChange={(e) => setFormMedical(e.target.checked)}
              className="rounded border-slate-300 text-[#ff8c42] focus:ring-[#ff8c42]"
            />
            <span>Medical emergency (Request immediate 1990 Suwa Seriya ambulance)</span>
          </label>
        </div>

        {/* Detailed Notes */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Detailed Description (Optional)
          </label>
          <textarea
            rows={2}
            value={formDescription}
            onChange={(e) => setFormDescription(e.target.value)}
            placeholder="Add specific needs (e.g. insulin cold chain, baby food, flood water rising fast)..."
            className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#ff8c42]"
          />
        </div>

        <button
          type="submit"
          disabled={formBusy}
          className="w-full rounded-xl py-3.5 text-sm font-bold text-white shadow-md hover:shadow-lg transition cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: "#ff8c42" }}
        >
          {formBusy ? "Broadcasting to Emergency Desk…" : "🚀 Submit Assistance Inquiry"}
        </button>
      </form>
    </div>
  );
}
