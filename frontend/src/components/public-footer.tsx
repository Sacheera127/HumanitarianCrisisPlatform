import Link from "next/link";
import Image from "next/image";

export default function PublicFooter() {
  return (
    <footer
      className="bg-[#f8f9fa] text-slate-700 pt-14 pb-8 px-4 sm:px-6 border-t border-slate-200"
      suppressHydrationWarning
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 lg:grid-cols-4 sm:grid-cols-2">
          {/* Col 1: Brand & Description */}
          <div>
            <div className="mb-3">
              <Image
                src="/images/sl-dms-logo.jpg"
                alt="Sri Lankan Disaster Management System - SL-DMS"
                width={170}
                height={55}
                className="h-12 w-auto object-contain"
              />
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Sri Lanka National Disaster Management & Emergency Response System. Coordinated assistance, real-time alerts, and transparent humanitarian relief.
            </p>
            <div className="mt-4 flex gap-3 text-xs font-semibold">
              <a href="tel:119" className="text-rose-600 font-bold hover:underline">Police: 119</a>
              <span className="text-slate-300">·</span>
              <a href="tel:1990" className="text-emerald-600 font-bold hover:underline">Ambulance: 1990</a>
              <span className="text-slate-300">·</span>
              <a href="tel:117" className="text-amber-600 font-bold hover:underline">DMC: 117</a>
            </div>
          </div>

          {/* Col 2: Navigation Pages */}
          <div>
            <h5 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3">System Navigation</h5>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><Link href="/" className="hover:text-slate-900 transition">Home</Link></li>
              <li><Link href="/weather" className="hover:text-slate-900 transition font-medium text-blue-700">Hydro-Meteorological Telemetry & Radar</Link></li>
              <li><Link href="/inquiries" className="hover:text-slate-900 transition">Emergency Inquiries</Link></li>
              <li><Link href="/campaigns" className="hover:text-slate-900 transition">Donation Campaigns</Link></li>
              <li><Link href="/agencies" className="hover:text-slate-900 transition">Agencies & Districts</Link></li>
              <li><Link href="/news" className="hover:text-slate-900 transition">Disaster News & Archive</Link></li>
              <li><Link href="/contacts" className="hover:text-slate-900 transition">Emergency Contacts Directory</Link></li>
            </ul>
          </div>

          {/* Col 3: Citizen & Staff Services */}
          <div>
            <h5 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3">Citizen & Staff Services</h5>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><Link href="/inquiries" className="hover:text-slate-900 transition">Submit Assistance Inquiry</Link></li>
              <li><Link href="/portal" className="hover:text-slate-900 transition">Track Inquiry Status</Link></li>
              <li><Link href="/portal?tab=volunteers" className="hover:text-slate-900 transition">Volunteer Response Network</Link></li>
              <li><Link href="/donor" className="hover:text-slate-900 transition">Relief Aid Contributions</Link></li>
              <li><Link href="/dashboard" className="hover:text-slate-900 transition">Command Operations Centre</Link></li>
              <li><Link href="/login" className="hover:text-slate-900 transition">Official Staff Sign In</Link></li>
            </ul>
          </div>

          {/* Col 4: Stay in the loop newsletter */}
          <div>
            <h5 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3">Emergency SMS & Alerts</h5>
            <p className="text-xs text-slate-600 mb-3">
              Receive instant flood, weather radar, and NBRO landslide bulletins for your district.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Your phone or email"
                className="w-full rounded-xl bg-white border border-slate-300 px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#005288]"
              />
              <button
                type="button"
                className="rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90 shrink-0"
                style={{ backgroundColor: "#005288" }}
              >
                Subscribe
              </button>
            </div>
            <small className="text-[11px] text-slate-500 mt-2 block">
              Official emergency notifications. Unsubscribe anytime.
            </small>
          </div>
        </div>

        <hr className="my-8 border-slate-200" />

        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
          <p>© 2026 Sri Lanka Disaster Management System. All rights reserved by group AH.</p>
          <div className="flex gap-4">
            <span className="hover:text-slate-700">Privacy Policy</span>
            <span className="hover:text-slate-700">Terms of Service</span>
            <span className="hover:text-slate-700">Cookie Policy</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
