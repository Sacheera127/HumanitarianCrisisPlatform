"use client";
import dynamic from "next/dynamic";
import { useApi } from "@/lib/api-client";
import { Badge, Card, statusTone, PageHeader } from "@/components/ui";
const CrisisMap = dynamic(() => import("@/components/map"), { ssr: false });

interface Alert { id: number; title: string; body: string; severity: string; createdAt: string }
interface Shelter { id: number; name: string; address: string; lat: number; lng: number; capacity: number; occupancy: number; wheelchairAccessible: boolean; hasMedical: boolean; facilities: string; status: string }

export default function InfoPage() {
  const { data: alerts } = useApi<Alert[]>("/api/alerts");
  const { data: shelters } = useApi<Shelter[]>("/api/shelters");
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Public information" title="Verified alerts, shelters & service centres" sub="Only alerts verified by coordinators are shown. Shelter availability updates in real time." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Public alerts">
          <ul className="space-y-3">{alerts?.map((a) => (<li key={a.id} className="rounded-lg border border-slate-200 p-3"><div className="flex items-center justify-between"><p className="font-medium">{a.title}</p><Badge tone={statusTone(a.severity)}>{a.severity}</Badge></div><p className="mt-1 text-sm text-slate-600">{a.body}</p></li>))}</ul>
        </Card>
        <Card title="Shelter map">
          <CrisisMap center={{ lat: 6.66, lng: 80.15 }} zoom={9} markers={(shelters ?? []).map((s) => ({ lat: s.lat, lng: s.lng, label: `<b>${s.name}</b><br/>${s.capacity - s.occupancy} places free`, color: s.capacity - s.occupancy > 0 ? "#059669" : "#dc2626" }))} height={320} />
        </Card>
      </div>
      <Card title="Approved shelters">
        <div className="space-y-4">
          {shelters?.map((s) => {
            const free = Math.max(0, s.capacity - s.occupancy);
            const occupancyPct = Math.min(100, Math.round((s.occupancy / Math.max(1, s.capacity)) * 100));
            const isFull = free === 0;
            return (
              <div
                key={s.id}
                className="rounded-2xl border border-slate-200/90 p-4.5 bg-white hover:border-slate-300 transition-all shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-base font-bold text-slate-900">{s.name}</h4>
                    <p className="mt-0.5 text-xs text-slate-500">{s.address}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-full bg-blue-50 border border-blue-200/80 px-3 py-0.5 text-xs font-bold text-blue-600">
                      open
                    </span>
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                        isFull
                          ? "bg-rose-50 border border-rose-200 text-rose-700"
                          : "bg-emerald-50 border border-emerald-200 text-emerald-700"
                      }`}
                    >
                      {isFull ? "Full" : `${free} free`}
                    </span>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${occupancyPct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700 tabular-nums">
                    {s.occupancy}/{s.capacity}
                  </span>
                  <span>·</span>
                  {s.wheelchairAccessible && (
                    <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] text-blue-700 font-medium">
                      ♿
                    </span>
                  )}
                  {s.hasMedical && (
                    <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 text-[11px] text-rose-700 font-medium">
                      🏥
                    </span>
                  )}
                  <span className="text-slate-500 text-[11px]">
                    {s.facilities ? s.facilities.replace(/,/g, ", ") : "Meals, Showers, Medical"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
