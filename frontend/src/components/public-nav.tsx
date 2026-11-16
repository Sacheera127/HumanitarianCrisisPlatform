"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { useGoogleCitizen } from "@/lib/google-auth";

interface PublicNavProps {
  activePage?: "home" | "inquiries" | "campaigns" | "agencies" | "news" | "about" | "contacts" | "volunteer";
}

export default function PublicNav({ activePage = "home" }: PublicNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const { user: citizenUser, logout } = useGoogleCitizen();
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navLinks = [
    { href: "/", label: "Home", key: "home" },
    { href: "/inquiries", label: "Inquiries", key: "inquiries" },
    { href: "/campaigns", label: "Campaigns", key: "campaigns" },
    { href: "/agencies", label: "Agencies", key: "agencies" },
    { href: "/news", label: "News", key: "news" },
    { href: "/contacts", label: "Contacts", key: "contacts" },
  ];

  return (
    <header
      className="sticky top-0 z-50 bg-white border-b border-slate-200/90 shadow-[0_2px_15px_rgba(0,0,0,0.04)]"
      suppressHydrationWarning
    >
      {/* ── Top Trilingual Header Column (Sinhala, Tamil & English Centered in Low Dark Color) ── */}
      <div className="bg-slate-100/90 border-b border-slate-200/80 py-1.5 px-4">
        <div className="mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-1.5">

          {/* Left: Emergency Hotlines Teaser */}
          <div className="hidden lg:flex items-center gap-3 text-xs font-bold shrink-0">
            <a href="tel:119" className="inline-flex items-center gap-1 text-rose-600 hover:underline">
              <span>🚨</span> Police: 119
            </a>
            <span className="text-slate-300">|</span>
            <a href="tel:1990" className="inline-flex items-center gap-1 text-emerald-600 hover:underline">
              <span>🚑</span> Suwa Seriya: 1990
            </a>
            <span className="text-slate-300">|</span>
            <a href="tel:117" className="inline-flex items-center gap-1 text-amber-700 hover:underline">
              <span>📞</span> DMC: 117
            </a>
          </div>

          {/* Center: Trilingual Title in low dark color column */}
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-center text-xs sm:text-[12.5px] font-medium text-slate-700">
            <span className="font-bold text-slate-800">ශ්‍රී ලංකා ආපදා කළමනාකරණ පද්ධතිය</span>
            <span className="text-slate-400 hidden sm:inline">•</span>
            <span className="text-slate-600 font-semibold">இலங்கை அனர்த்த முகாமைத்துவ கட்டமைப்பு</span>
            <span className="text-slate-400 hidden sm:inline">•</span>
            <span className="font-bold text-slate-700">Sri Lanka Disaster Management System</span>
          </div>

          {/* Right: Islandwide 24/7 status */}
          <div className="hidden lg:flex items-center text-[11px] font-semibold text-slate-500 shrink-0">
            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> 24/7 National Emergency
            </span>
          </div>
        </div>
      </div>

      {/* ── Main Navigation Bar (Spacious, Clear & Beautiful) ── */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-18 sm:h-20 items-center justify-between gap-4">

          {/* ── Official Brand Logo with generous right margin ── */}
          <Link href="/" className="flex items-center shrink-0 mr-4 sm:mr-8 group py-1">
            <Image
              src="/images/sl-dms-logo.jpg"
              alt="Sri Lankan Disaster Management System - SL-DMS"
              width={180}
              height={58}
              priority
              className="h-12 sm:h-14 w-auto object-contain transition-transform group-hover:scale-[1.02]"
            />
          </Link>

          {/* ── Desktop Nav Links — Centered with ample space (Never collides with logo) ── */}
          <nav className="hidden lg:flex items-center justify-center gap-6 xl:gap-8 flex-1 text-[15px] font-semibold">
            {navLinks.map((link) => {
              const active = activePage === link.key || (activePage === "about" && link.key === "news");
              return (
                <Link
                  key={link.key}
                  href={link.href}
                  className="relative py-2 transition-colors duration-150 whitespace-nowrap"
                  style={{
                    color: active ? "#ff8c42" : "#475569",
                  }}
                  onMouseEnter={(e) => {
                    if (!active) e.currentTarget.style.color = "#ff8c42";
                  }}
                  onMouseLeave={(e) => {
                    if (!active) e.currentTarget.style.color = "#475569";
                  }}
                >
                  {link.label}
                  {active && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full"
                      style={{ backgroundColor: "#ff8c42" }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* ── Right side: AI Advisor + [User Profile with Name & Photo OR Sign In] + Request Help ── */}
          <div className="flex items-center gap-2.5 shrink-0 ml-auto lg:ml-0">
            {/* Quick Emergency Hotlines (shown on wide screens) */}
            <div className="hidden 2xl:flex items-center gap-1.5 mr-1">
              <a
                href="tel:119"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition shadow-xs"
                title="Call 119 Police Emergency"
              >
                <span>🚨 119</span>
              </a>
              <a
                href="tel:1990"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition shadow-xs"
                title="Call 1990 Suwa Seriya Ambulance"
              >
                <span>🚑 1990</span>
              </a>
            </div>

            {/* AI Advisor Button */}
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("open-ai-assistant"));
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition shadow-xs hover:opacity-90 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: "rgba(255,140,66,0.12)",
                color: "#ff8c42",
                border: "1px solid rgba(255,140,66,0.3)",
              }}
              title="Open AI Disaster Assistant & Early Warning Advisor"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#ff8c42]"></span>
              </span>
              <span>AI Advisor</span>
            </button>

            {/* ── Right Side Corner: Logged in User with Photo & Name, or Sign In Button ── */}
            {citizenUser ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 p-1 pl-1.5 sm:px-3 sm:py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 transition shadow-xs cursor-pointer group"
                  title={`${citizenUser.fullName} (${citizenUser.email})`}
                >
                  <img
                    src={citizenUser.picture}
                    alt={citizenUser.fullName}
                    className="h-8 w-8 sm:h-9 sm:w-9 rounded-full object-cover ring-2 ring-[#ff8c42]"
                    referrerPolicy="no-referrer"
                  />
                  <div className="hidden sm:flex flex-col text-left mr-0.5">
                    <span className="text-xs font-bold text-slate-800 leading-tight truncate max-w-[110px] md:max-w-[140px]">
                      {citizenUser.fullName}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-600 leading-none">
                      {citizenUser.role === "volunteer" ? "Volunteer Verified ✓" : "Citizen Verified ✓"}
                    </span>
                  </div>
                  <svg
                    className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform ${
                      userDropdownOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Dropdown Menu for Logged In User */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white p-3 shadow-xl border border-slate-200 z-50 animate-fade-in">
                    <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                      <img
                        src={citizenUser.picture}
                        alt={citizenUser.fullName}
                        className="h-10 w-10 rounded-full object-cover ring-2 ring-[#ff8c42]"
                        referrerPolicy="no-referrer"
                      />
                      <div className="truncate">
                        <p className="text-xs font-bold text-slate-900 truncate">{citizenUser.fullName}</p>
                        <p className="text-[11px] text-slate-500 font-mono truncate">{citizenUser.email}</p>
                        <span
                          className={`inline-block mt-0.5 rounded-full px-2 py-0.5 text-[9px] font-bold border ${
                            citizenUser.role === "volunteer"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-300 font-extrabold"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}
                        >
                          {citizenUser.role === "volunteer" ? "Emergency Volunteer ✓" : "Citizen (Inquiries Only)"}
                        </span>
                      </div>
                    </div>

                    <div className="py-2 space-y-1 text-xs">
                      {citizenUser.role === "volunteer" && (
                        <Link
                          href="/volunteer"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-emerald-800 bg-emerald-50 hover:bg-emerald-100/90 transition font-extrabold border border-emerald-200 shadow-2xs"
                        >
                          <span>🧑‍🚒</span>
                          <span>Volunteer Command Hub</span>
                        </Link>
                      )}
                      <Link
                        href="/portal"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-800 bg-orange-50/60 hover:bg-orange-100/70 text-[#ff8c42] transition font-bold"
                      >
                        <span>📊</span>
                        <span>{citizenUser.role === "volunteer" ? "Citizen & Inquiry Portal" : "Citizen Dashboard"}</span>
                      </Link>
                      <Link
                        href="/inquiries"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition font-semibold"
                      >
                        <span>🆘</span>
                        <span>Submit Assistance Inquiry</span>
                      </Link>
                      <Link
                        href="/portal?tab=inquiries"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition font-semibold"
                      >
                        <span>📋</span>
                        <span>Track My Inquiries</span>
                      </Link>
                      <Link
                        href="/portal?tab=map"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition font-semibold"
                      >
                        <span>🗺️</span>
                        <span>Weather Map & Shelters</span>
                      </Link>
                      <Link
                        href="/portal?tab=volunteers"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition font-semibold"
                      >
                        <span>🧑‍🚒</span>
                        <span>Volunteer Hub & Apply</span>
                      </Link>
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 text-xs font-bold transition cursor-pointer"
                      >
                        <span>🚪</span>
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center rounded-lg px-3.5 py-2 text-sm font-semibold transition duration-150 whitespace-nowrap"
                style={{
                  color: "#ff8c42",
                  border: "1.5px solid #ff8c42",
                  backgroundColor: "transparent",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "rgba(255,140,66,0.08)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                }}
              >
                Sign In
              </Link>
            )}

            <Link
              href="/inquiries"
              className="inline-flex items-center rounded-lg px-4 sm:px-5 py-2 text-sm font-semibold text-white shadow-xs hover:shadow-md transition duration-150 whitespace-nowrap"
              style={{
                backgroundColor: "#ff8c42",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#e06e2f";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#ff8c42";
              }}
            >
              Request Help
            </Link>

            {/* Mobile menu hamburger button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden ml-1 p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile menu ── */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-100 bg-white shadow-lg">
          {/* Trilingual Title for Mobile */}
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 text-center text-xs text-slate-600 font-medium">
            <div className="font-bold text-slate-800">ශ්‍රී ලංකා ආපදා කළමනාකරණ පද්ධතිය</div>
            <div className="text-[11px] text-slate-600">இலங்கை அனர்த்த முகாமைத்துவ கட்டமைப்பு</div>
            <div className="text-[11px] text-slate-500 font-semibold">Sri Lanka Disaster Management System</div>
          </div>

          <div className="px-4 py-3 space-y-1">
            {navLinks.map((link) => {
              const active = activePage === link.key || (activePage === "about" && link.key === "news");
              return (
                <Link
                  key={link.key}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-4 py-2.5 text-sm font-semibold transition"
                  style={{
                    color: active ? "#ff8c42" : "#334155",
                    backgroundColor: active ? "rgba(255,140,66,0.08)" : "transparent",
                  }}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* AI Advisor Button on Mobile */}
          <div className="px-4 pt-1">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("open-ai-assistant"));
                }
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition shadow-xs"
              style={{
                backgroundColor: "rgba(255,140,66,0.12)",
                color: "#ff8c42",
                border: "1px solid rgba(255,140,66,0.3)",
              }}
            >
              <span>🤖 Open AI Disaster Advisor & Area Alerts</span>
            </button>
          </div>

          {/* Mobile Hotlines */}
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs mt-2">
            <span className="font-semibold text-slate-600">Hotlines:</span>
            <div className="flex gap-3 font-bold">
              <a href="tel:119" className="text-rose-600">🚨 119</a>
              <a href="tel:1990" className="text-emerald-600">🚑 1990</a>
              <a href="tel:117" className="text-amber-600">📞 117</a>
            </div>
          </div>

          {/* Mobile Profile / Sign In Section */}
          {citizenUser ? (
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src={citizenUser.picture}
                  alt={citizenUser.fullName}
                  className="h-9 w-9 rounded-full object-cover ring-2 ring-[#ff8c42]"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <p className="text-xs font-bold text-slate-900">{citizenUser.fullName}</p>
                  <p className="text-[10px] text-slate-500 font-mono">{citizenUser.email}</p>
                  <span className="text-[9px] font-bold text-emerald-600">Citizen Verified ✓</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="text-xs font-bold text-rose-600 hover:underline px-2 py-1"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="px-4 pb-4 pt-2 flex gap-3">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center rounded-lg py-2.5 text-sm font-semibold"
                style={{ color: "#ff8c42", border: "1.5px solid #ff8c42" }}
              >
                Sign In
              </Link>
              <Link
                href="/inquiries"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center rounded-lg py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: "#ff8c42" }}
              >
                Request Help
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
