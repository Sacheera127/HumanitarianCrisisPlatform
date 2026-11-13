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
        <div className="grid gap-3 md:grid-cols-2">{shelters?.map((s) => { const free = s.capacity - s.occupancy; return (<div key={s.id} className="rounded-lg border border-slate-200 p-3"><div className="flex items-center justify-between"><p className="font-medium">{s.name}</p><Badge tone={free > 0 ? "green" : "red"}>{free > 0 ? `${free} free` : "Full"}</Badge></div><p className="text-sm text-slate-600">{s.address}</p><p className="mt-1 text-xs text-slate-500">{s.wheelchairAccessible ? "♿ Accessible · " : ""}{s.hasMedical ? "🏥 Medical · " : ""}{s.facilities}</p></div>); })}</div>
      </Card>
    </div>
  );
}
