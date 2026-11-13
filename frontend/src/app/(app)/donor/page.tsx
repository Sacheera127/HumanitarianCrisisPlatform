"use client";
import { useState } from "react";
import { api, fmtAgo, money, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, Card, Empty, Field, Stat, inputCls, PageHeader } from "@/components/ui";

interface Campaign { id: number; name: string; goalAmount: number; raisedAmount: number; spentAmount: number; expenditures: { id: number; amount: number; purpose: string; category: string; createdAt: string }[] }
interface Donation { id: number; kind: string; amount: number | null; itemDescription: string | null; itemQuantity: number | null; category: string; reviewStatus: string; createdAt: string; campaignId: number | null }

export default function DonorPage() {
  const { data: camps, reload } = useApi<Campaign[]>("/api/campaigns");
  const { data: mine, reload: reloadM } = useApi<Donation[]>("/api/donations");
  const [f, setF] = useState({ kind: "monetary", campaignId: "", amount: "", itemDescription: "", itemQuantity: "", category: "general" });
  const [msg, setMsg] = useState<string | null>(null);
  const total = mine?.filter((d) => d.kind === "monetary" && d.reviewStatus === "accepted").reduce((a, d) => a + (d.amount ?? 0), 0) ?? 0;
  return (
    <div className="space-y-6">
      <PageHeader title="Donor dashboard" sub={<>Contribute to campaigns and see exactly how funds are spent. Payment processing is a safe sandbox — no real charges.</>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 stagger"><Stat label="My accepted donations" value={money(total)} tone="green" /><Stat label="Donations made" value={mine?.length ?? 0} /><Stat label="Campaigns" value={camps?.length ?? 0} /></div>
      {msg && <Alert tone="blue">{msg}</Alert>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Make a donation">
          <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); try { const d = await api<Donation>("/api/donations", { method: "POST", json: { ...f, campaignId: f.campaignId ? Number(f.campaignId) : undefined, amount: f.amount ? Number(f.amount) : undefined, itemQuantity: f.itemQuantity ? Number(f.itemQuantity) : undefined } }); setMsg(d.reviewStatus === "under_review" ? "Thank you — your donation is pending a routine verification review." : "Thank you! Your donation has been recorded."); reload(); reloadM(); } catch (err) { setMsg((err as Error).message); } }}>
            <Field label="Campaign"><select className={inputCls} value={f.campaignId} onChange={(e) => setF({ ...f, campaignId: e.target.value })}><option value="">General fund</option>{camps?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Type"><select className={inputCls} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="monetary">Monetary</option><option value="material">Material (goods)</option></select></Field>
            {f.kind === "monetary" ? <Field label="Amount (USD)"><input className={inputCls} type="number" min={1} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} required /></Field> : <div className="grid grid-cols-2 gap-2"><Field label="Items"><input className={inputCls} value={f.itemDescription} onChange={(e) => setF({ ...f, itemDescription: e.target.value })} required /></Field><Field label="Quantity"><input className={inputCls} type="number" min={1} value={f.itemQuantity} onChange={(e) => setF({ ...f, itemQuantity: e.target.value })} required /></Field></div>}
            <Field label="Designate for"><select className={inputCls} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{["general", "food", "water", "medical", "shelter", "logistics"].map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Button type="submit" variant="success">Donate</Button>
          </form>
        </Card>
        <Card title="Transparency report">
          {camps?.map((c) => (<div key={c.id} className="mb-4"><div className="flex justify-between text-sm"><p className="font-medium">{c.name}</p><span>{Math.round((c.raisedAmount / c.goalAmount) * 100)}%</span></div><div className="mt-1 h-2 overflow-hidden rounded bg-slate-100"><div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (c.raisedAmount / c.goalAmount) * 100)}%` }} /></div><p className="text-xs text-slate-500">Raised {money(c.raisedAmount)} · Spent {money(c.spentAmount)} · Goal {money(c.goalAmount)}</p>{c.expenditures.length > 0 && <ul className="mt-1 text-xs text-slate-600">{c.expenditures.slice(0, 4).map((e) => <li key={e.id}>• {money(e.amount)} — {e.purpose} ({e.category})</li>)}</ul>}</div>))}
        </Card>
      </div>
      <Card title="My donations">{!mine ? null : mine.length === 0 ? <Empty>No donations yet.</Empty> : <ul className="space-y-1 text-sm">{mine.map((d) => <li key={d.id} className="flex justify-between rounded border border-slate-200 p-2"><span>{d.kind === "monetary" ? money(d.amount) : `${d.itemQuantity} × ${d.itemDescription}`} · {d.category} · {fmtAgo(d.createdAt)}</span><Badge tone={d.reviewStatus === "accepted" ? "green" : d.reviewStatus === "rejected" ? "red" : "amber"}>{d.reviewStatus.replace("_", " ")}</Badge></li>)}</ul>}</Card>
    </div>
  );
}
