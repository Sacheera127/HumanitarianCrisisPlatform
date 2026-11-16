"use client";

import { useState, useRef, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import { useGoogleCitizen } from "@/lib/google-auth";
import {
  submitVolunteerApplicationApi,
  saveVolunteerApplication,
  type VolunteerApplication,
  SRI_LANKA_DISTRICTS_LIST,
  VOLUNTEER_SKILL_OPTIONS,
  AVAILABILITY_OPTIONS,
} from "@/lib/volunteer-applications";

interface VolunteerApplicationFormProps {
  onSuccess?: (application: VolunteerApplication) => void;
  onCancel?: () => void;
  className?: string;
}

export default function VolunteerApplicationForm({
  onSuccess,
  onCancel,
  className = "",
}: VolunteerApplicationFormProps) {
  const { user: citizenUser } = useGoogleCitizen();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form states
  const [fullName, setFullName] = useState(citizenUser?.fullName || "");
  const [email, setEmail] = useState(citizenUser?.email || "");
  const [phone, setPhone] = useState("+94 ");
  const [nicNumber, setNicNumber] = useState("");
  const [nicImageUrl, setNicImageUrl] = useState<string>("");
  const [nicImageFileName, setNicImageFileName] = useState<string>("");
  const [location, setLocation] = useState("");
  const [district, setDistrict] = useState("Ratnapura");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [reason, setReason] = useState("");
  const [skills, setSkills] = useState<string[]>([
    "First Aid & Paramedic",
    "Search & Rescue",
  ]);
  const [availability, setAvailability] = useState("emergency_only");
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Status & validation states
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState<VolunteerApplication | null>(null);

  // Sri Lanka NIC Validation helper
  // Old format: 9 digits followed by 'V' or 'X' (e.g. 967812345V)
  // New format: 12 digits (e.g. 199428503140)
  const isValidNic = (nic: string): boolean => {
    const cleaned = nic.trim().toUpperCase();
    const oldRegex = /^[0-9]{9}[VX]$/;
    const newRegex = /^[0-9]{12}$/;
    return oldRegex.test(cleaned) || newRegex.test(cleaned);
  };

  // Image file handler - converts image to Base64 data URL
  const handleImageFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please upload a valid image file (JPG, PNG, or WEBP).");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg("Image size exceeds 8MB. Please upload a smaller photo.");
      return;
    }

    setErrorMsg(null);
    setNicImageFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setNicImageUrl(result);
    };
    reader.readAsDataURL(file);
  };

  // Toggle skills checkbox
  const toggleSkill = (skillLabel: string) => {
    if (skills.includes(skillLabel)) {
      setSkills(skills.filter((s) => s !== skillLabel));
    } else {
      setSkills([...skills, skillLabel]);
    }
  };


  // Handle Form Submission - Directly saves to SQL Server database table
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validation
    if (!fullName.trim()) {
      setErrorMsg("Please enter your full legal name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (!phone.trim() || phone.trim() === "+94") {
      setErrorMsg("Please enter an active contact phone number (+94...).");
      return;
    }

    const cleanedNic = nicNumber.trim().toUpperCase();
    if (!cleanedNic) {
      setErrorMsg("National Identity Card (NIC) number is mandatory.");
      return;
    }
    if (!isValidNic(cleanedNic)) {
      setErrorMsg("Invalid Sri Lanka NIC format. Enter 9 digits with V/X (e.g. 967812345V) or 12 digits (e.g. 199428503140).");
      return;
    }

    if (!nicImageUrl) {
      setErrorMsg("Please upload a clear photo/scan of your National Identity Card (NIC).");
      return;
    }

    if (!location.trim()) {
      setErrorMsg("Please provide your street address / location.");
      return;
    }

    if (!city.trim()) {
      setErrorMsg("Please provide your city / town.");
      return;
    }

    if (!postalCode.trim()) {
      setErrorMsg("Please provide your postal code.");
      return;
    }

    if (!reason.trim() || reason.trim().length < 20) {
      setErrorMsg("Please explain your reason and motivation to join as an Emergency Volunteer (at least 20 characters).");
      return;
    }

    if (!agreeTerms) {
      setErrorMsg("You must confirm the truthfulness of your submission and agree to coordinator vetting.");
      return;
    }

    setSubmitting(true);

    try {
      const application = await submitVolunteerApplicationApi({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        nicNumber: cleanedNic,
        nicImageUrl,
        location: location.trim(),
        district,
        city: city.trim(),
        postalCode: postalCode.trim(),
        reason: reason.trim(),
        skills,
        availability,
      });

      setSubmittedApp(application);
      if (onSuccess) onSuccess(application);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to submit volunteer application.");
    } finally {
      setSubmitting(false);
    }
  };

  // Render Submitted Confirmation Card
  if (submittedApp) {
    return (
      <div className={`rounded-3xl border border-emerald-200 bg-white p-6 sm:p-8 shadow-sm ${className}`}>
        <div className="flex flex-col items-center text-center">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-emerald-100 text-emerald-700 text-3xl mb-4">
            ✓
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 uppercase tracking-wider">
            Application Submitted Successfully
          </span>
          <h2 className="mt-3 text-2xl font-bold text-slate-900">
            Emergency Volunteer Application Lodged
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-lg">
            Your application has been routed to the{" "}
            <strong className="text-slate-800">{submittedApp.district} Volunteer Coordinator</strong>.
            Your NIC identity card and response qualifications will be verified before field deployment.
          </p>

          <div className="mt-6 w-full max-w-xl rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-5 text-left space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Application Reference</span>
                <p className="font-mono text-base font-extrabold text-[#ff8c42]">{submittedApp.id}</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Review Status</span>
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                    Pending Coordinator Approval
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700">
              <div>
                <span className="font-semibold text-slate-500 block">Applicant Name</span>
                <span className="font-medium">{submittedApp.fullName}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-500 block">National Identity Card (NIC)</span>
                <span className="font-mono font-bold text-slate-900">{submittedApp.nicNumber}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-500 block">Contact Phone & Email</span>
                <span className="font-medium">{submittedApp.phone} · {submittedApp.email}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-500 block">District & City</span>
                <span className="font-medium">{submittedApp.city}, {submittedApp.district} ({submittedApp.postalCode})</span>
              </div>
              <div className="sm:col-span-2">
                <span className="font-semibold text-slate-500 block">Residential Address</span>
                <span className="font-medium">{submittedApp.location}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="font-semibold text-slate-500 block">Reason for Joining</span>
                <p className="mt-0.5 rounded-lg bg-white p-2.5 border border-slate-200 text-slate-600 italic">
                  &ldquo;{submittedApp.reason}&rdquo;
                </p>
              </div>
            </div>

            {submittedApp.nicImageUrl && (
              <div className="pt-2 border-t border-slate-200">
                <span className="text-xs font-semibold text-slate-500 block mb-1.5">Submitted NIC Card Photo</span>
                <div className="relative h-28 w-48 rounded-xl overflow-hidden border border-slate-300 shadow-2xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={submittedApp.nicImageUrl}
                    alt="Uploaded NIC Card"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-3 justify-center">
            <button
              type="button"
              onClick={() => {
                setSubmittedApp(null);
                setNicNumber("");
                setNicImageUrl("");
                setNicImageFileName("");
                setReason("");
              }}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
            >
              Submit Another Application
            </button>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-90"
                style={{ backgroundColor: "#ff8c42" }}
              >
                Return to Volunteer Hub
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs ${className}`}>
      {/* ── Form Header ── */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#ff8c42] mb-2 border border-orange-200/60">
            <span>🧑‍🚒</span> Sri Lanka Emergency Volunteer Corps
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Apply to Become an Emergency Volunteer
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Approved by the District Volunteer Coordinator. Assist with search & rescue, emergency medical response, and islandwide relief distribution.
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="self-start sm:self-center text-xs font-bold text-slate-500 hover:text-slate-800 transition rounded-lg border border-slate-200 px-3 py-1.5 bg-[#f8f9fa]"
          >
            ✕ Cancel
          </button>
        )}
      </div>

      {/* ── Error Banner ── */}
      {errorMsg && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800 animate-shake">
          <span className="text-base leading-none">⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ── SECTION 1: Personal & Contact Information ── */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
            <span>👤</span> 1. Personal & Contact Details
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Full Legal Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Kasun Thiwanka Perera"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:outline-none focus:ring-2 focus:ring-[#ff8c42]/20 transition shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. kasun.perera@gmail.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:outline-none focus:ring-2 focus:ring-[#ff8c42]/20 transition shadow-2xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Active Mobile / WhatsApp Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+94 77 123 4567"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:outline-none focus:ring-2 focus:ring-[#ff8c42]/20 transition shadow-2xs"
              />
              <span className="mt-1 block text-[11px] text-slate-500">
                District Coordinators dispatch emergency tasks and call alerts via SMS / WhatsApp.
              </span>
            </div>
          </div>
        </div>

        {/* ── SECTION 2: Mandatory NIC Details & Image Upload ── */}
        <div className="pt-2 border-t border-slate-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
            <span>🪪</span> 2. National Identity Card (NIC) Verification
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* NIC Number */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                NIC Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={12}
                value={nicNumber}
                onChange={(e) => setNicNumber(e.target.value.toUpperCase())}
                placeholder="e.g. 967812345V or 199428503140"
                className="w-full font-mono rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:outline-none focus:ring-2 focus:ring-[#ff8c42]/20 transition shadow-2xs tracking-wider"
              />
              <span className="mt-1 block text-[11px] text-slate-500">
                Sri Lanka Old format (9 digits + V/X) or New Smart NIC (12 digits).
              </span>
            </div>

            {/* Official Identity Notice */}
            <div className="flex flex-col justify-center rounded-xl bg-slate-50 p-3 border border-slate-200 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-700">Official Identity Verification</span>
              <span>Your NIC card is vetted confidentially by the District Volunteer Coordinator for field emergency deployments.</span>
            </div>

            {/* NIC Image Upload Dropzone */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                NIC Card Photo / Image <span className="text-rose-500">*</span>
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageFileChange}
                className="hidden"
              />

              {!nicImageUrl ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#ff8c42] bg-[#f8f9fa] hover:bg-orange-50/20 p-6 text-center transition group"
                >
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-2xl mx-auto shadow-2xs border border-slate-200 group-hover:scale-110 transition">
                    📸
                  </div>
                  <p className="mt-2 text-xs font-bold text-slate-800">
                    Click or drag & drop to upload NIC card photo
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    PNG, JPG, or WEBP up to 8MB. Ensure name and NIC number are clearly readable.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                  <div className="relative h-28 w-44 shrink-0 rounded-xl overflow-hidden border border-emerald-300 bg-white shadow-2xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={nicImageUrl}
                      alt="NIC Card Preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 text-center sm:text-left">
                    <div className="inline-flex items-center gap-1 text-emerald-800 text-xs font-bold mb-1">
                      <span>✓</span> NIC Image Attached
                    </div>
                    <p className="text-xs font-semibold text-slate-800 truncate">
                      {nicImageFileName || "National_ID_Card.jpg"}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      This photo will be displayed to the Volunteer Coordinator for credential authentication.
                    </p>
                    <div className="mt-2.5 flex items-center gap-2 justify-center sm:justify-start">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-lg bg-white border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs"
                      >
                        Change Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNicImageUrl("");
                          setNicImageFileName("");
                        }}
                        className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition shadow-2xs"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── SECTION 3: Location, District, City & Postal Code ── */}
        <div className="pt-2 border-t border-slate-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
            <span>📍</span> 3. Location, District & Address
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            {/* Location (Street Address) */}
            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Street Address / Location <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. No. 45/A, Temple Road, Weralupe"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:outline-none focus:ring-2 focus:ring-[#ff8c42]/20 transition shadow-2xs"
              />
            </div>

            {/* District */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                District <span className="text-rose-500">*</span>
              </label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:border-[#ff8c42] focus:outline-none focus:ring-2 focus:ring-[#ff8c42]/20 transition shadow-2xs cursor-pointer"
              >
                {SRI_LANKA_DISTRICTS_LIST.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist} District
                  </option>
                ))}
              </select>
            </div>

            {/* City */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                City / Town <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Ratnapura Town"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:outline-none focus:ring-2 focus:ring-[#ff8c42]/20 transition shadow-2xs"
              />
            </div>

            {/* Postal Code */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Postal Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="e.g. 70000"
                className="w-full font-mono rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:outline-none focus:ring-2 focus:ring-[#ff8c42]/20 transition shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* ── SECTION 4: Skills & Availability ── */}
        <div className="pt-2 border-t border-slate-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
            <span>🛠️</span> 4. Skills & Emergency Availability
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Disaster Response Skills (Select all that apply)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {VOLUNTEER_SKILL_OPTIONS.map((opt) => {
                  const isChecked = skills.includes(opt.label);
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => toggleSkill(opt.label)}
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs transition cursor-pointer ${
                        isChecked
                          ? "border-[#ff8c42] bg-orange-50/70 text-[#ff8c42] font-bold shadow-2xs"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 font-medium"
                      }`}
                    >
                      <span className="text-base">{opt.icon}</span>
                      <span className="flex-1 truncate">{opt.label}</span>
                      <span
                        className={`h-4 w-4 rounded-md border flex items-center justify-center text-[10px] ${
                          isChecked
                            ? "bg-[#ff8c42] border-[#ff8c42] text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {isChecked ? "✓" : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Availability Tier
              </label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:border-[#ff8c42] focus:outline-none focus:ring-2 focus:ring-[#ff8c42]/20 transition shadow-2xs cursor-pointer"
              >
                {AVAILABILITY_OPTIONS.map((avail) => (
                  <option key={avail.value} value={avail.value}>
                    {avail.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ── SECTION 5: Reason to Join as Volunteer ── */}
        <div className="pt-2 border-t border-slate-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
            <span>✍️</span> 5. Motivation & Experience
          </h3>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Reason to Join as a Volunteer <span className="text-rose-500">*</span>
          </label>
          <textarea
            required
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why you want to join as an Emergency Volunteer, past relief/rescue experience, medical knowledge, or equipment (e.g. boats, 4x4, generators, chain saws) you can mobilize..."
            className="w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:outline-none focus:ring-2 focus:ring-[#ff8c42]/20 transition shadow-2xs leading-relaxed"
          />
          <div className="flex justify-between items-center mt-1 text-[11px] text-slate-500">
            <span>This statement helps the Volunteer Coordinator assign suitable rescue teams.</span>
            <span>{reason.length} characters</span>
          </div>
        </div>

        {/* ── Declaration & Terms ── */}
        <div className="rounded-2xl border border-slate-200 bg-[#f8f9fa] p-4 text-xs">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              required
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#ff8c42] focus:ring-[#ff8c42] cursor-pointer"
            />
            <span className="text-slate-700 leading-relaxed font-medium">
              I certify that all details, National Identity Card (NIC) number and photo uploaded above are genuine and belong to me. I agree to undergo vetting by the District Volunteer Coordinator and comply with the Sri Lanka National Disaster Management emergency volunteer code of conduct.
            </span>
          </label>
        </div>

        {/* ── Actions ── */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <div className="text-[11px] text-slate-500">
            🔒 Official Government Disaster Volunteer Registration
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="w-full sm:w-auto rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto rounded-xl px-7 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:opacity-90 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              style={{ backgroundColor: "#ff8c42" }}
            >
              {submitting ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Submitting Application…
                </>
              ) : (
                <>
                  <span>🤝 Submit Volunteer Application</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
