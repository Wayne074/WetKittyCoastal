import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../server/routers";
import { useEffect, useState, type FormEvent } from "react";
import { setPageMeta } from "@/const";
import { trpc } from "@/lib/trpc";

const input =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-[color:var(--teal)]";

function usd(value: number) {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function date(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const MODE_LABEL: Record<string, string> = {
  "stripe-test": "Stripe TEST mode: codes are real test-mode promotion codes.",
  "stripe-live": "Stripe LIVE: approving creates a real promotion code customers can use.",
  "dry-run": "Dry run: codes are saved here only. Referral links still track orders, but the code won't work at Stripe checkout until live codes are switched on.",
};

function Login({ configured, onDone }: { configured: boolean; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const login = trpc.affiliates.admin.login.useMutation({ onSuccess: onDone });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    login.mutate({ password });
  };
  return (
    <div className="container max-w-md py-16">
      <h1 className="mb-2 text-3xl">Affiliate admin</h1>
      {!configured ? (
        <p className="text-muted-foreground">
          The admin password isn&apos;t set. Add <code>AFFILIATE_ADMIN_PASSWORD</code> (8+ characters) to the site&apos;s
          environment variables and restart.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label htmlFor="admin-pass" className="block text-sm font-semibold">Password</label>
          <input id="admin-pass" type="password" autoComplete="current-password" className={input} value={password} onChange={e => setPassword(e.target.value)} />
          {login.error ? <p role="alert" className="text-sm font-semibold text-[#9a2b1f]">{login.error.message}</p> : null}
          <button className="btn btn-primary w-full" disabled={login.isPending}>Sign in</button>
        </form>
      )}
    </div>
  );
}


type Overview = inferRouterOutputs<AppRouter>["affiliates"]["admin"]["overview"];
type Row = Overview["affiliates"][number];

function Settings({ data, onSaved }: { data: Overview; onSaved: () => void }) {
  const [form, setForm] = useState({
    commissionPct: String(data.settings.commissionPct),
    discountPct: String(data.settings.discountPct),
    cookieDays: String(data.settings.cookieDays),
  });
  const save = trpc.affiliates.admin.saveSettings.useMutation({ onSuccess: onSaved });
  return (
    <form
      className="grid gap-4 rounded-2xl border border-border bg-card p-5 md:grid-cols-4"
      onSubmit={e => {
        e.preventDefault();
        save.mutate({
          commissionPct: Number(form.commissionPct),
          discountPct: Number(form.discountPct),
          cookieDays: Number(form.cookieDays),
        });
      }}
    >
      <div>
        <label htmlFor="set-commission" className="mb-1 block text-sm font-semibold">Commission %</label>
        <input id="set-commission" type="number" min={0} max={90} step="0.5" className={input} value={form.commissionPct} onChange={e => setForm(f => ({ ...f, commissionPct: e.target.value }))} />
      </div>
      <div>
        <label htmlFor="set-discount" className="mb-1 block text-sm font-semibold">Customer discount %</label>
        <input id="set-discount" type="number" min={0} max={90} step="0.5" className={input} value={form.discountPct} onChange={e => setForm(f => ({ ...f, discountPct: e.target.value }))} />
      </div>
      <div>
        <label htmlFor="set-days" className="mb-1 block text-sm font-semibold">Referral cookie (days)</label>
        <input id="set-days" type="number" min={1} max={365} className={input} value={form.cookieDays} onChange={e => setForm(f => ({ ...f, cookieDays: e.target.value }))} />
      </div>
      <div className="flex items-end">
        <button className="btn btn-primary w-full" disabled={save.isPending}>{save.isSuccess ? "Saved" : "Save settings"}</button>
      </div>
      <p className="text-xs text-muted-foreground md:col-span-4">
        New rates apply to affiliates you approve from now on. Each approved affiliate keeps the rates they were approved with.
        Commission is figured on the order subtotal after the discount, not shipping or tax.
      </p>
      <p className="text-xs text-muted-foreground md:col-span-4">
        Payout policy: paid monthly by PayPal once an affiliate&apos;s balance reaches at least $25; smaller balances
        carry over to the next month. This is information only; record payouts as usual.
      </p>
    </form>
  );
}

function AffiliateCard({ a, refresh }: { a: Row; refresh: () => void }) {
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState(a.owed > 0 ? a.owed.toFixed(2) : "");
  const [note, setNote] = useState("");
  const approve = trpc.affiliates.admin.approve.useMutation({ onSuccess: refresh });
  const reject = trpc.affiliates.admin.reject.useMutation({ onSuccess: refresh });
  const paid = trpc.affiliates.admin.markPaid.useMutation({ onSuccess: () => { setNote(""); refresh(); } });
  const badge =
    a.status === "approved" ? "bg-[#e3f4ef] text-[#0f5b4f]" : a.status === "pending" ? "bg-[#fff3d6] text-[#6b4b00]" : "bg-muted text-muted-foreground";
  const error = approve.error?.message || reject.error?.message || paid.error?.message;
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl">{a.name}</h3>
          <p className="text-sm text-muted-foreground">{a.email} · PayPal: <strong className="text-foreground">{a.paypalEmail}</strong></p>
          <p className="text-sm text-muted-foreground">Socials: {a.socials}</p>
          {a.note ? <p className="mt-1 text-sm text-muted-foreground">“{a.note}”</p> : null}
          <p className="mt-1 text-xs text-muted-foreground">Applied {date(a.createdAt)}{a.decidedAt ? ` · ${a.status} ${date(a.decidedAt)}` : ""}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${badge}`}>{a.status}</span>
      </div>

      {a.status === "approved" ? (
        <div className="mt-4 grid gap-2 text-sm md:grid-cols-2">
          <div>Code: <strong>{a.code}</strong> ({a.discountPct}% off, {a.commissionPct}% commission){a.promoMode === "dry-run" ? " · not in Stripe yet" : a.promoMode === "stripe-test" ? " · Stripe test" : ""}</div>
          <div className="truncate">Referral link: <a className="text-teal underline" href={a.referralLink ?? "#"}>{a.referralLink}</a></div>
          <div className="truncate md:col-span-2">Private stats link: <a className="text-teal underline" href={a.statsLink}>{a.statsLink}</a></div>
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm md:grid-cols-6">
        {[
          ["Clicks", String(a.clicks)],
          ["Orders", String(a.orders)],
          ["Sales", usd(a.sales)],
          ["Commission", usd(a.commission)],
          ["Paid", usd(a.paid)],
          ["Owed", usd(a.owed)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-muted/60 p-2">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{k}</div>
            <div className={`font-bold tabular-nums ${k === "Owed" && a.owed > 0 ? "text-[#9a2b1f]" : ""}`}>{v}</div>
          </div>
        ))}
      </div>

      {a.status === "pending" ? (
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <div className="min-w-[180px] flex-1">
            <label htmlFor={`code-${a.id}`} className="mb-1 block text-xs font-semibold">Promo code (optional, auto if blank)</label>
            <input id={`code-${a.id}`} className={input} value={code} maxLength={20} placeholder="e.g. JAKE10" onChange={e => setCode(e.target.value.toUpperCase())} />
          </div>
          <button className="btn btn-primary" disabled={approve.isPending} onClick={() => approve.mutate({ id: a.id, code: code || undefined })}>Approve</button>
          <button className="btn btn-outline" disabled={reject.isPending} onClick={() => reject.mutate({ id: a.id })}>Reject</button>
        </div>
      ) : null}

      {a.status === "approved" ? (
        <form
          className="mt-4 flex flex-wrap items-end gap-2"
          onSubmit={e => {
            e.preventDefault();
            paid.mutate({ affiliateId: a.id, amount: Number(amount), note });
          }}
        >
          <div className="w-32">
            <label htmlFor={`amt-${a.id}`} className="mb-1 block text-xs font-semibold">Paid by PayPal ($)</label>
            <input id={`amt-${a.id}`} type="number" min={0.01} step="0.01" className={input} value={amount} onChange={e => setAmount(e.target.value)} />
          </div>
          <div className="min-w-[160px] flex-1">
            <label htmlFor={`note-${a.id}`} className="mb-1 block text-xs font-semibold">Note (PayPal transaction id)</label>
            <input id={`note-${a.id}`} className={input} value={note} maxLength={300} onChange={e => setNote(e.target.value)} />
          </div>
          <button className="btn btn-outline" disabled={paid.isPending || !Number(amount)}>Mark paid</button>
          <button type="button" className="btn btn-outline" disabled={reject.isPending} onClick={() => { if (confirm(`Deactivate ${a.name}'s code?`)) reject.mutate({ id: a.id }); }}>Deactivate</button>
        </form>
      ) : null}
      {error ? <p role="alert" className="mt-2 text-sm font-semibold text-[#9a2b1f]">{error}</p> : null}
    </div>
  );
}

export default function AffiliateAdminPage() {
  useEffect(() => {
    setPageMeta("Affiliate Admin | Wet Kitty Coastal", "Affiliate admin.");
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      document.head.appendChild(robots);
    }
    robots.setAttribute("content", "noindex, nofollow");
  }, []);
  const utils = trpc.useUtils();
  const session = trpc.affiliates.admin.session.useQuery(undefined, { retry: false });
  const overview = trpc.affiliates.admin.overview.useQuery(undefined, { enabled: Boolean(session.data?.signedIn), retry: false });
  const logout = trpc.affiliates.admin.logout.useMutation({ onSuccess: () => void utils.affiliates.admin.invalidate() });
  const refresh = () => void utils.affiliates.admin.overview.invalidate();
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "owed">("all");

  if (session.isLoading) return <div className="container py-16 text-muted-foreground">Loading…</div>;
  if (!session.data?.signedIn)
    return <Login configured={Boolean(session.data?.configured)} onDone={() => void utils.affiliates.admin.invalidate()} />;
  const data = overview.data;
  if (!data) return <div className="container py-16 text-muted-foreground">Loading affiliates…</div>;

  const totals = data.affiliates.reduce(
    (t, a) => ({ owed: t.owed + Math.max(0, a.owed), sales: t.sales + a.sales, pending: t.pending + (a.status === "pending" ? 1 : 0) }),
    { owed: 0, sales: 0, pending: 0 }
  );
  const shown = data.affiliates.filter(a =>
    filter === "all" ? true : filter === "owed" ? a.owed > 0 : a.status === filter
  );

  return (
    <div className="min-h-screen bg-background">
      <section className="border-b border-border/60 bg-card">
        <div className="container max-w-5xl py-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="eyebrow mb-2 block">Admin</span>
              <h1 className="text-3xl md:text-4xl">Affiliates</h1>
            </div>
            <button className="btn btn-outline" onClick={() => logout.mutate()}>Sign out</button>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{MODE_LABEL[data.promoMode]}</p>
          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-border p-3"><div className="text-xs uppercase text-muted-foreground">Pending</div><div className="text-2xl font-bold">{totals.pending}</div></div>
            <div className="rounded-xl border border-border p-3"><div className="text-xs uppercase text-muted-foreground">Affiliate sales</div><div className="text-2xl font-bold tabular-nums">{usd(totals.sales)}</div></div>
            <div className="rounded-xl border border-border p-3"><div className="text-xs uppercase text-muted-foreground">Owed (PayPal)</div><div className="text-2xl font-bold tabular-nums">{usd(totals.owed)}</div></div>
          </div>
        </div>
      </section>
      <section className="container max-w-5xl space-y-6 py-8">
        <Settings data={data} onSaved={refresh} />
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter affiliates">
          {(["all", "pending", "approved", "owed"] as const).map(f => (
            <button key={f} role="tab" aria-selected={filter === f} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${filter === f ? "border-foreground bg-foreground text-background" : "border-border"}`} onClick={() => setFilter(f)}>
              {f === "owed" ? "Owed money" : f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        {shown.length ? shown.map(a => <AffiliateCard key={a.id} a={a} refresh={refresh} />) : <p className="text-muted-foreground">No affiliates here yet. Share {data.siteUrl}/affiliates to get applications.</p>}
        {data.payouts.length ? (
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-3 text-xl">Payout history</h2>
            <table className="w-full text-sm">
              <tbody>
                {data.payouts.map(p => (
                  <tr key={p.id} className="border-t border-border"><td className="py-1.5">{date(p.paidAt)}</td><td className="py-1.5">{p.affiliateName}</td><td className="py-1.5 text-muted-foreground">{p.note}</td><td className="py-1.5 text-right tabular-nums">{usd(p.amount)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}
