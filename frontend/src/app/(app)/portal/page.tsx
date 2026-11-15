"use client";
import Link from "next/link";
import { useApi, fmtAgo } from "@/lib/api-client";
import { Badge, Button, Card, Empty, statusTone, priorityTone, priorityLabel, PageHeader } from "@/components/ui";

interface Req { id: number; referenceCode: string; title: string; category: string; status: string; priorityScore: number | null; createdAt: string; locationText: string; peopleAffected: number; feedbackRating: number | null }

export default function PortalHome() {
  const { data, loading, error } = useApi<Req[]>("/api/requests");
  const steps = ["submitted", "under_review", "verified", "assigned", "in_progress", "fulfilled"];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader title="My assistance requests" sub={<>Track status and receive updates in your preferred language.</>} />
        <Link href="/portal/new"><Button variant="brand" size="lg">🆘 Request assistance</Button></Link>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {loading && <p className="text-sm text-slate-500">Loading…</p>}
      {data && data.length === 0 && <Empty>You have not submitted any requests yet.</Empty>}
      <div className="grid gap-4 md:grid-cols-2 stagger">
        {data?.map((r) => {
          const idx = steps.indexOf(r.status);
          return (
            <Card key={r.id} accent={["rejected","merged"].includes(r.status) ? undefined : ["fulfilled","closed"].includes(r.status) ? "green" : "red"}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-xl">{({food:"🍚",water:"💧",medicine:"💊",shelter:"🏠",transport:"🚐",rescue:"🚨",accessibility:"♿",other:"📌"} as Record<string,string>)[r.category] ?? "📌"}</span><div><p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{r.referenceCode} · {fmtAgo(r.createdAt)}</p><h3 className="font-semibold text-slate-900">{r.title}</h3><p className="text-sm text-slate-600">{r.category} · {r.peopleAffected} people · {r.locationText}</p></div></div>
                <Badge tone={statusTone(r.status)}>{r.status.replace("_", " ")}</Badge>
              </div>
              {["rejected", "merged"].includes(r.status) ? <p className="mt-3 text-xs text-slate-500">{r.status === "merged" ? "Combined with another request covering the same need." : "This request could not be verified. Contact the coordination desk."}</p> : (
                <ol className="mt-3 flex items-center gap-1" aria-label="Progress">
                  {steps.map((s, i) => <li key={s} className={`h-1.5 flex-1 rounded-full ${i <= idx || r.status === "closed" ? "bg-emerald-500" : "bg-slate-200"}`} title={s} />)}
                </ol>
              )}
              <div className="mt-3 flex items-center justify-between">
                <Badge tone={priorityTone(r.priorityScore)}>priority: {priorityLabel(r.priorityScore)}</Badge>
                <Link href={`/portal/requests/${r.id}`} className="text-sm font-semibold text-rose-600 hover:text-rose-700">View details →</Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
