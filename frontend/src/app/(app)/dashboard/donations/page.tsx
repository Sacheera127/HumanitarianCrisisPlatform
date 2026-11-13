"use client";
import { useState } from "react";
import { api, fmtAgo, money, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, Card, Empty, Field, Stat, Table, inputCls, statusTone, PageHeader } from "@/components/ui";

interface Campaign { id: number; name: string; goalAmount: number; raisedAmount: number; spentAmount: number; currency: string; expenditures: { id: number; amount: number; purpose: string; category: string; createdAt: string }[] }
interface Donation { id: number; donorName: string; kind: string; amount: number | null; itemDescription: string | null; itemQuantity: number | null; category: string; flagged: boolean; flagReason: string | null; reviewStatus: string; createdAt: string; campaignId: number | null }

export default function DonationsPage() {
  const { data: camps, reload } = useApi<Campaign[]>("/api/campaigns");
  const { data: dons, reload: reloadD } = useApi<Donation[]>("/api/donations");
  const { data: me } = useApi<{ role: string }>("/api/auth/me");
  const canReview = me && ["admin", "coordinator"].includes(me.role);
  const [msg, setMsg] = useState<string | null>(null);
  const [ef, setEf] = useState({ campaignId: "", amount: "", purpose: "", category: "food" });
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); setMsg(ok); reload(); reloadD(); } catch (e) { setMsg((e as Error).message); } };
  const flagged = dons?.filter((d) => d.reviewStatus === "under_review") ?? [];
  return (
    <div className="space-y-6">
      <PageHeader title="Donations & campaigns" sub={<>Campaign tracking, expenditure transparency and suspicious-donation review.</>} />
      {camps && <div className="grid grid-cols-2 gap-3 md:grid-cols-4 stagger"><Stat label="Raised" value={money(camps.reduce((a, c) => a + c.raisedAmount, 0))} tone="green" /><Stat label="Spent" value={money(camps.reduce((a, c) => a + c.spentAmount, 0))} /><Stat label="Donations" value={dons?.length ?? 0} /><Stat label="Flagged for review" value={flagged.length} tone={flagged.length ? "red" : "slate"} /></div>}
      {msg && <Alert tone="blue">{msg}</Alert>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Campaigns & expenditure">
          {camps?.map((c) => (<div key={c.id} className="mb-4 rounded-lg border border-slate-200 p-3"><div className="flex justify-between text-sm"><p className="font-medium">{c.name}</p><span>{money(c.raisedAmount)} / {money(c.goalAmount)}</span></div><div className="mt-1 h-2 overflow-hidden rounded bg-slate-100"><div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (c.raisedAmount / c.goalAmount) * 100)}%` }} /></div><p className="mt-1 text-xs text-slate-500">Spent {money(c.spentAmount)} ({c.raisedAmount ? Math.round((c.spentAmount / c.raisedAmount) * 100) : 0}% of raised)</p>{c.expenditures.length > 0 && <ul className="mt-2 text-xs text-slate-600">{c.expenditures.slice(0, 5).map((e) => <li key={e.id}>• {money(e.amount)} — {e.purpose} ({e.category}) · {fmtAgo(e.createdAt)}</li>)}</ul>}</div>))}
          {me && ["admin", "coordinator", "logistics_manager"].includes(me.role) && (
            <form className="grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); act(() => api("/api/expenditures", { method: "POST", json: { ...ef, campaignId: Number(ef.campaignId), amount: Number(ef.amount) } }), "Expenditure recorded."); }}>
              <Field label="Campaign"><select className={inputCls} value={ef.campaignId} onChange={(e) => setEf({ ...ef, campaignId: e.target.value })} required><option value="">—</option>{camps?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="Amount (USD)"><input className={inputCls} type="number" min={1} value={ef.amount} onChange={(e) => setEf({ ...ef, amount: e.target.value })} required /></Field>
              <Field label="Purpose"><input className={inputCls} value={ef.purpose} onChange={(e) => setEf({ ...ef, purpose: e.target.value })} required /></Field>
              <Field label="Category"><select className={inputCls} value={ef.category} onChange={(e) => setEf({ ...ef, category: e.target.value })}>{["food", "water", "medical", "shelter", "logistics", "general"].map((c) => <option key={c}>{c}</option>)}</select></Field>
              <div className="sm:col-span-2"><Button size="sm" type="submit">Record expenditure</Button></div>
            </form>
          )}
        </Card>
        <Card title="Donations ledger">
          {!dons ? null : dons.length === 0 ? <Empty>No donations.</Empty> : <Table head={["Donor", "Donation", "Category", "Status", "When", ""]}>{dons.map((d) => <tr key={d.id} className={d.flagged ? "bg-red-50/40" : ""}><td className="px-2 py-2 font-medium">{d.donorName}</td><td className="px-2 py-2">{d.kind === "monetary" ? money(d.amount) : `${d.itemQuantity} × ${d.itemDescription}`}</td><td className="px-2 py-2">{d.category}</td><td className="px-2 py-2"><Badge tone={d.reviewStatus === "accepted" ? "green" : d.reviewStatus === "rejected" ? "red" : "amber"}>{d.reviewStatus.replace("_", " ")}</Badge>{d.flagReason && <p className="max-w-xs text-[11px] text-red-700">{d.flagReason}</p>}</td><td className="px-2 py-2 text-xs">{fmtAgo(d.createdAt)}</td><td className="px-2 py-2">{canReview && d.reviewStatus === "under_review" && <div className="flex gap-1"><Button size="sm" variant="success" onClick={() => act(() => api(`/api/donations/${d.id}/review`, { method: "POST", json: { decision: "accepted", note: "Verified by finance" } }), "Accepted.")}>Accept</Button><Button size="sm" variant="danger" onClick={() => act(() => api(`/api/donations/${d.id}/review`, { method: "POST", json: { decision: "rejected", note: "Could not verify source" } }), "Rejected.")}>Reject</Button></div>}</td></tr>)}</Table>}
        </Card>
      </div>
    </div>
  );
}
