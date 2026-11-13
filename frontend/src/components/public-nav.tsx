"use client";

import Link from "next/link";
import { useState } from "react";

interface PublicNavProps {
  activePage?: "home" | "inquiries" | "campaigns" | "agencies" | "about" | "contacts";
}

export default function PublicNav({ activePage = "home" }: PublicNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Home", key: "home" },
    { href: "/inquiries", label: "Inquiries", key: "inquiries" },
    { href: "/campaigns", label: "Campaigns", key: "campaigns" },
    { href: "/agencies", label: "Agencies", key: "agencies" },
    { href: "/about", label: "About", key: "about" },
    { href: "/contacts", label: "Contacts", key: "contacts" },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-100 shadow-[0_2px_15px_rgba(0,0,0,0.04)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between">

          {/* ── Brand Logo ── */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <div
              className="h-10 w-10 rounded-xl grid place-items-center text-xl font-bold shadow-xs transition-transform group-hover:scale-105"
              style={{ backgroundColor: "rgba(255,140,66,0.12)", color: "#ff8c42" }}
            >
              🛡️
            </div>
            <div className="leading-tight">
              <span className="text-2xl font-black tracking-tight" style={{ letterSpacing: "-0.5px" }}>
                <span style={{ color: "#ff8c42" }}>SL</span>
                <span className="text-slate-800">-DMS</span>
              </span>
              <span
                className="block text-[10px] font-bold uppercase tracking-wider"
                style={{ color: "#ff8c42" }}
              >
                Sri Lanka
              </span>
            </div>
          </Link>

          {/* ── Desktop Nav Links — Centered ── */}
          <nav className="hidden lg:flex items-center gap-8 text-[15px] font-semibold">
            {navLinks.map((link) => {
              const active = activePage === link.key;
              return (
                <Link
                  key={link.key}
                  href={link.href}
                  className="relative py-2 transition-colors duration-150"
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

          {/* ── Right side: 119/1990 Emergency Badges + Sign In + Request Help ── */}
          <div className="flex items-center gap-3">
            {/* Quick Emergency Hotlines */}
            <div className="hidden xl:flex items-center gap-2 mr-1">
              <a
                href="tel:119"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition shadow-xs"
                title="Call 119 Police Emergency"
              >
                <span>🚨</span>
                <span>119 Police</span>
              </a>
              <a
                href="tel:1990"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition shadow-xs"
                title="Call 1990 Suwa Seriya Ambulance"
              >
                <span>🚑</span>
                <span>1990 Ambulance</span>
              </a>
            </div>

            <Link
              href="/login"
              className="hidden sm:inline-flex items-center rounded-lg px-4 py-2 text-sm font-semibold transition duration-150"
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

            <Link
              href="/portal/new"
              className="inline-flex items-center rounded-lg px-5 py-2 text-sm font-semibold text-white shadow-xs hover:shadow-md transition duration-150"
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

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden ml-1 p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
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
          <div className="px-4 py-3 space-y-1">
            {navLinks.map((link) => {
              const active = activePage === link.key;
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

          {/* Mobile Hotlines */}
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">Hotlines:</span>
            <div className="flex gap-3 font-bold">
              <a href="tel:119" className="text-rose-600">🚨 119</a>
              <a href="tel:1990" className="text-emerald-600">🚑 1990</a>
              <a href="tel:117" className="text-amber-600">📞 117</a>
            </div>
          </div>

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
              href="/portal/new"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 text-center rounded-lg py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: "#ff8c42" }}
            >
              Request Help
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
