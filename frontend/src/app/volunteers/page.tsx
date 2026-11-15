"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import PublicNav from "@/components/public-nav";
import PublicFooter from "@/components/public-footer";
import VolunteerApplicationForm from "@/components/volunteer-application-form";
import {
  getMyVolunteerApplications,
  type VolunteerApplication,
} from "@/lib/volunteer-applications";
import { useGoogleCitizen } from "@/lib/google-auth";

export default function PublicVolunteersPage() {
  const { user: citizenUser } = useGoogleCitizen();
  const [activeTab, setActiveTab] = useState<"apply" | "status" | "info">("apply");
  const [myApplications, setMyApplications] = useState<VolunteerApplication[]>([]);
  const [selectedAppModal, setSelectedAppModal] = useState<VolunteerApplication | null>(null);

  // Load applications
  useEffect(() => {
    const loadApps = () => {
      const myApps = getMyVolunteerApplications(citizenUser?.email);
      setMyApplications(myApps);
    };

    loadApps();
    const handleChanged = () => loadApps();
    window.addEventListener("volunteer-applications-changed", handleChanged);
    return () => window.removeEventListener("volunteer-applications-changed", handleChanged);
  }, [citizenUser?.email]);

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col justify-between">
      <PublicNav activePage="volunteer" />

      <main className="flex-1 pb-16">
        {/* ── Hero Section ── */}
        <section className="bg-white border-b border-slate-200/90 py-12 px-4 sm:px-6">
          <div className="mx-auto max-w-5xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3.5 py-1.5 text-xs font-bold text-[#ff8c42] border border-orange-200/80 mb-4 shadow-2xs">
              <span>🇱🇰</span> National Volunteer Emergency Corps
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Join Frontline Disaster Responders in Sri Lanka
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
              When monsoons strike, Kalu Ganga floods lowlands, or landslides threaten hill slopes, certified citizen volunteers save lives. Apply with your National Identity Card (NIC) to join vetted district response teams.
            </p>

            {/* Quick Stats Banner */}
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto">
              <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3 text-center">
                <div className="text-2xl font-black text-[#ff8c42]">25</div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">Districts Covered</div>
              </div>
              <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3 text-center">
                <div className="text-2xl font-black text-emerald-600">100%</div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">NIC Verified</div>
              </div>
              <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3 text-center">
                <div className="text-2xl font-black text-blue-600">24/7</div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">Alert Dispatch</div>
              </div>
              <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3 text-center">
                <div className="text-2xl font-black text-purple-600">Free</div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">First Aid Gear</div>
              </div>
            </div>

            {/* Switcher Navigation */}
            <div className="mt-8 inline-flex items-center rounded-2xl bg-slate-100 p-1.5 border border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab("apply")}
                className={`rounded-xl px-5 py-2 text-xs font-bold transition cursor-pointer ${
                  activeTab === "apply"
                    ? "bg-white text-[#ff8c42] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                ✍️ Apply as a Volunteer
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("status")}
                className={`rounded-xl px-5 py-2 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "status"
                    ? "bg-white text-[#ff8c42] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                📋 Application Status
                {myApplications.length > 0 && (
                  <span className="rounded-full bg-[#ff8c42] px-1.5 py-0.2 text-[10px] text-white">
                    {myApplications.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("info")}
                className={`rounded-xl px-5 py-2 text-xs font-bold transition cursor-pointer ${
                  activeTab === "info"
                    ? "bg-white text-[#ff8c42] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                ℹ️ Duties & Protocol
              </button>
            </div>
          </div>
        </section>

        {/* ── Content Body ── */}
        <section className="mx-auto max-w-4xl px-4 sm:px-6 pt-10">
          {/* TAB 1: APPLICATION FORM */}
          {activeTab === "apply" && (
            <VolunteerApplicationForm
              onSuccess={() => {
                setActiveTab("status");
              }}
            />
          )}

          {/* TAB 2: MY APPLICATION STATUS */}
          {activeTab === "status" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Volunteer Application History
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Track your volunteer credential review and approval by the District Volunteer Coordinator.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("apply")}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90 self-start sm:self-center"
                  style={{ backgroundColor: "#ff8c42" }}
                >
                  + New Application
                </button>
              </div>

              {myApplications.length === 0 ? (
                <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center">
                  <div className="text-4xl mb-3">📭</div>
                  <h3 className="text-base font-bold text-slate-800">No Volunteer Applications Found</h3>
                  <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                    You have not submitted a volunteer registration yet. Submit your application with your NIC card details to join.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("apply")}
                    className="mt-4 rounded-xl px-5 py-2 text-xs font-bold text-white shadow-xs"
                    style={{ backgroundColor: "#ff8c42" }}
                  >
                    Apply Now
                  </button>
                </div>
              ) : (
                <div className="grid gap-4">
                  {myApplications.map((app) => {
                    const statusColor =
                      app.status === "approved"
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : app.status === "rejected"
                        ? "bg-rose-100 text-rose-800 border-rose-200"
                        : "bg-amber-100 text-amber-800 border-amber-200";

                    return (
                      <div
                        key={app.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-sm transition"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-3">
                            <span className="grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-xl border border-orange-200">
                              🧑‍🚒
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-sm text-slate-900">{app.fullName}</h4>
                                <span className="font-mono text-xs text-slate-500 font-semibold">({app.id})</span>
                              </div>
                              <p className="text-xs text-slate-500">
                                {app.district} District · {app.city} · Applied {new Date(app.appliedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div>
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider border ${statusColor}`}>
                              <span className="h-2 w-2 rounded-full bg-current" />
                              {app.status === "approved"
                                ? "Verified & Approved"
                                : app.status === "rejected"
                                ? "Declined by Coordinator"
                                : "Under Coordinator Review"}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div>
                            <span className="font-semibold text-slate-500 block">NIC Number</span>
                            <span className="font-mono font-bold text-slate-900">{app.nicNumber}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-500 block">Location / Address</span>
                            <span className="text-slate-700">{app.location}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-500 block">Postal Code</span>
                            <span className="text-slate-700">{app.postalCode}</span>
                          </div>
                        </div>

                        <div className="mt-3">
                          <span className="font-semibold text-xs text-slate-500 block mb-1">Reason to Join</span>
                          <p className="rounded-xl bg-[#f8f9fa] border border-slate-200 p-2.5 text-xs text-slate-700 italic">
                            &ldquo;{app.reason}&rdquo;
                          </p>
                        </div>

                        {app.nicImageUrl && (
                          <div className="mt-3 flex items-center justify-between pt-3 border-t border-slate-100">
                            <div className="flex items-center gap-2.5">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={app.nicImageUrl}
                                alt="NIC Card"
                                className="h-10 w-16 object-cover rounded-lg border border-slate-300"
                              />
                              <span className="text-xs text-slate-500">NIC Card Attached</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedAppModal(app)}
                              className="text-xs font-bold text-[#ff8c42] hover:underline"
                            >
                              View NIC Card Details →
                            </button>
                          </div>
                        )}

                        {app.status === "approved" && (
                          <div className="mt-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 flex items-center gap-2">
                            <span>🎖️</span>
                            <span>
                              <strong>Congratulations!</strong> You have been verified by the {app.reviewedBy || "Volunteer Coordinator"}. Your district deployment roster is now active.
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DUTIES & PROTOCOL */}
          {activeTab === "info" && (
            <div className="space-y-6">
              <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
                  Volunteer Roles & Responsibilities
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mb-6">
                  Volunteers operate under the direct oversight of District Volunteer Coordinators, the Disaster Management Centre (DMC), and the Sri Lanka Red Cross Society.
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-[#f8f9fa] p-4">
                    <div className="text-2xl mb-1.5">🌊</div>
                    <h4 className="font-bold text-sm text-slate-900">Flood Evacuation & Boat Logistics</h4>
                    <p className="text-xs text-slate-600 mt-1">
                      Operating non-motorized and motorized rescue crafts along Kelani, Kalu, Gin, and Nilwala rivers to assist isolated families.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-[#f8f9fa] p-4">
                    <div className="text-2xl mb-1.5">🩺</div>
                    <h4 className="font-bold text-sm text-slate-900">First Aid & Suwa Seriya Support</h4>
                    <p className="text-xs text-slate-600 mt-1">
                      Assisting EMT 1990 paramedics at temporary staging grounds, distributing ORS hydration packets, insulin, and wound dressings.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-[#f8f9fa] p-4">
                    <div className="text-2xl mb-1.5">🍚</div>
                    <h4 className="font-bold text-sm text-slate-900">Dry Rations & Community Kitchens</h4>
                    <p className="text-xs text-slate-600 mt-1">
                      Tallying relief supply trucks, packaging standard food hampers, and managing hygienic cooked meals at temple assembly halls.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-[#f8f9fa] p-4">
                    <div className="text-2xl mb-1.5">🪪</div>
                    <h4 className="font-bold text-sm text-slate-900">NIC Identity & Background Vetting</h4>
                    <p className="text-xs text-slate-600 mt-1">
                      All personnel are vetted against National Identity Card records to ensure safety for women, children, and vulnerable disaster victims.
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setActiveTab("apply")}
                    className="rounded-xl px-6 py-2.5 text-xs font-bold text-white shadow-xs"
                    style={{ backgroundColor: "#ff8c42" }}
                  >
                    Start Your Application Now
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ── NIC Card Image Modal ── */}
        {selectedAppModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-fade-in">
            <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Uploaded National Identity Card</h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {selectedAppModal.fullName} · NIC: {selectedAppModal.nicNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAppModal(null)}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100"
                >
                  ✕
                </button>
              </div>

              <div className="relative h-64 w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedAppModal.nicImageUrl}
                  alt="NIC Document Preview"
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="mt-4 text-xs text-slate-600 space-y-1">
                <p>
                  <strong>Location:</strong> {selectedAppModal.location}, {selectedAppModal.city}, {selectedAppModal.district} ({selectedAppModal.postalCode})
                </p>
                <p>
                  <strong>Reason:</strong> {selectedAppModal.reason}
                </p>
              </div>

              <div className="mt-5 text-right">
                <button
                  type="button"
                  onClick={() => setSelectedAppModal(null)}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
