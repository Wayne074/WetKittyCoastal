import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "wouter";
import { setPageMeta } from "@/const";
import { trpc } from "@/lib/trpc";
import { EmailLink } from "./Info";

const input =
  "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-[color:var(--teal)]";
const label = "mb-1.5 block text-sm font-semibold text-foreground";

function Hero({ eyebrow, title, intro }: { eyebrow: string; title: string; intro: ReactNode }) {
  return (
    <section className="border-b border-border/60 bg-card">
      <div className="container max-w-4xl py-12 md:py-16">
        <span className="eyebrow mb-3 block">{eyebrow}</span>
        <h1 className="text-3xl md:text-5xl">{title}</h1>
        <div className="mt-4 max-w-2xl text-muted-foreground">{intro}</div>
      </div>
    </section>
  );
}

function usd(value: number) {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function date(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/* ---------------------------------------------------------------- */
/* Apply                                                             */
/* ---------------------------------------------------------------- */

export function AffiliateApplyPage() {
  useEffect(() => {
    setPageMeta(
      "Affiliate Program | Wet Kitty Coastal",
      "Rep Wet Kitty Coastal. Apply to the affiliate program, share your code, and earn commission on every order."
    );
  }, []);
  const apply = trpc.affiliates.submitApplication.useMutation();
  const s = useProgramSettings();
  const [form, setForm] = useState({ name: "", email: "", paypalEmail: "", socials: "", note: "", website: "" });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm(f => ({ ...f, [key]: e.target.value }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    apply.mutate({ ...form, website: form.website || undefined });
  };

  return (
    <div className="min-h-screen bg-background">
      <Hero
        eyebrow="Affiliate program"
        title="Rep Wet Kitty"
        intro={
          <p>
            Love the brand and have people who listen? Apply below. Once you&apos;re approved you get your own promo
            code and referral link. Your people get {pct(s.discountPct)} off, and you earn {pct(s.commissionPct)}{" "}
            commission on every order that uses them.
          </p>
        }
      />
      <section className="container grid max-w-4xl gap-10 py-10 md:grid-cols-[1fr_1.2fr] md:py-14">
        <div className="space-y-6 text-muted-foreground">
          <div>
            <h2 className="mb-2 text-2xl text-foreground">How it works</h2>
            <ol className="list-decimal space-y-2 pl-5">
              <li>Apply with your socials and where your audience hangs out.</li>
              <li>We review every application by hand.</li>
              <li>Approved? You get a promo code and a referral link.</li>
              <li>Track clicks, orders and commission on your private stats page.</li>
              <li>We pay what you&apos;ve earned by PayPal.</li>
            </ol>
          </div>
          <div>
            <h2 className="mb-2 text-2xl text-foreground">The numbers</h2>
            <ul className="space-y-2">
              <li>
                <strong className="text-foreground">{pct(s.discountPct)} off for your people</strong> with your code
                or link.
              </li>
              <li>
                <strong className="text-foreground">{pct(s.commissionPct)} commission for you</strong> on the order
                subtotal after the discount, not counting shipping or tax.
              </li>
              <li>
                <strong className="text-foreground">{s.cookieDays}-day credit window.</strong> Sales count for{" "}
                {s.cookieDays} days after a link click, or whenever your code is used.
              </li>
              <li>
                <strong className="text-foreground">${AFFILIATE_PAYOUT_MINIMUM_USD} minimum, paid monthly.</strong>{" "}
                Payouts go out monthly by PayPal once your balance reaches at least $
                {AFFILIATE_PAYOUT_MINIMUM_USD}. A balance under ${AFFILIATE_PAYOUT_MINIMUM_USD} carries over to the
                next month.
              </li>
            </ul>
          </div>
          <div>
            <h2 className="mb-2 text-2xl text-foreground">The fine print</h2>
            <p>
              Read the{" "}
              <Link href="/affiliates/terms" className="font-semibold text-teal underline underline-offset-2">
                affiliate program terms
              </Link>
              .
            </p>
          </div>
          <div>
            <h2 className="mb-2 text-2xl text-foreground">Questions?</h2>
            <p>Email <EmailLink />.</p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          {apply.isSuccess ? (
            <div role="status">
              <h2 className="mb-2 text-2xl">Thanks, you&apos;re in the queue.</h2>
              <p className="text-muted-foreground">
                We&apos;ll review your application and email you at {form.email} with your code and links once you&apos;re approved.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate={false}>
              <h2 className="text-2xl">Apply</h2>
              <div>
                <label htmlFor="aff-name" className={label}>Name</label>
                <input id="aff-name" required minLength={2} maxLength={100} autoComplete="name" className={input} value={form.name} onChange={set("name")} />
              </div>
              <div>
                <label htmlFor="aff-email" className={label}>Email</label>
                <input id="aff-email" type="email" required autoComplete="email" className={input} value={form.email} onChange={set("email")} />
              </div>
              <div>
                <label htmlFor="aff-paypal" className={label}>PayPal email (for payouts)</label>
                <input id="aff-paypal" type="email" required className={input} value={form.paypalEmail} onChange={set("paypalEmail")} />
              </div>
              <div>
                <label htmlFor="aff-socials" className={label}>Socials</label>
                <input id="aff-socials" required minLength={2} maxLength={500} placeholder="@yourhandle on Instagram, TikTok, YouTube…" className={input} value={form.socials} onChange={set("socials")} />
              </div>
              <div>
                <label htmlFor="aff-note" className={label}>A short note (optional)</label>
                <textarea id="aff-note" rows={4} maxLength={1000} placeholder="Who's your crowd? How would you rep Wet Kitty?" className={input} value={form.note} onChange={set("note")} />
              </div>
              <div className="hidden" aria-hidden="true">
                <label htmlFor="aff-website">Website</label>
                <input id="aff-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
              </div>
              {apply.error ? (
                <p role="alert" className="text-sm font-semibold text-[#9a2b1f]">
                  Please check the form: name, a valid email and PayPal email, and your socials are required.
                </p>
              ) : null}
              <button type="submit" className="btn btn-primary w-full" disabled={apply.isPending}>
                {apply.isPending ? "Sending…" : "Send application"}
              </button>
              <p className="text-center text-sm text-muted-foreground">
                By applying, you agree to the{" "}
                <Link href="/affiliates/terms" className="font-semibold text-teal underline underline-offset-2">
                  affiliate program terms
                </Link>
                .
              </p>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Private stats                                                     */
/* ---------------------------------------------------------------- */

function Stat({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">{value}</div>
    </div>
  );
}

function CopyField({ value, id, title }: { value: string; id: string; title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <label htmlFor={id} className={label}>{title}</label>
      <div className="flex gap-2">
        <input id={id} readOnly value={value} className={input} onFocus={e => e.currentTarget.select()} />
        <button
          type="button"
          className="btn btn-outline shrink-0"
          onClick={() => {
            void navigator.clipboard?.writeText(value).then(() => setCopied(true));
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

export function AffiliateStatsPage() {
  const { token } = useParams<{ token: string }>();
  const stats = trpc.affiliates.stats.useQuery({ token: token ?? "" }, { enabled: Boolean(token && token.length >= 16), retry: false });
  useEffect(() => {
    setPageMeta("Affiliate Stats | Wet Kitty Coastal", "Your private Wet Kitty Coastal affiliate stats.");
    // Keep the secret link out of search engines.
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      document.head.appendChild(robots);
    }
    robots.setAttribute("content", "noindex, nofollow");
  }, []);

  if (stats.isLoading) {
    return <div className="container max-w-4xl py-16 text-muted-foreground">Loading your stats…</div>;
  }
  if (!stats.data) {
    return (
      <div className="container max-w-4xl py-16">
        <h1 className="mb-3 text-3xl">Link not found</h1>
        <p className="text-muted-foreground">Check the link from your approval email, or email <EmailLink />.</p>
      </div>
    );
  }
  const s = stats.data;
  return (
    <div className="min-h-screen bg-background">
      <Hero
        eyebrow="Affiliate stats"
        title={`Hey ${s.name.split(" ")[0]}`}
        intro={
          s.status === "approved" ? (
            <p>
              Your code gives your people {s.discountPct}% off, and you earn {s.commissionPct}% of each order (after the
              discount, before shipping and tax). This page is private: don&apos;t share the link.
            </p>
          ) : s.status === "pending" ? (
            <p>Your application is being reviewed. You&apos;ll get your code and referral link here once you&apos;re approved.</p>
          ) : (
            <p>This affiliate account isn&apos;t active. Questions? Email <EmailLink />.</p>
          )
        }
      />
      <section className="container max-w-4xl space-y-10 py-10 md:py-14">
        {s.code && s.referralLink ? (
          <div className="grid gap-4 md:grid-cols-2">
            <CopyField id="stats-code" title="Your promo code" value={s.code} />
            <CopyField id="stats-link" title="Your referral link" value={s.referralLink} />
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Stat title="Clicks" value={String(s.clicks)} />
          <Stat title="Orders" value={String(s.orders)} />
          <Stat title="Sales" value={usd(s.sales)} />
          <Stat title="Commission earned" value={usd(s.commission)} />
          <Stat title="Paid out" value={usd(s.paid)} />
          <Stat title="Owed to you" value={usd(s.owed)} />
        </div>
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="mb-3 text-xl">Recent orders</h2>
            {s.recentOrders.length ? (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-muted-foreground"><th className="py-1">Date</th><th className="py-1 text-right">Sale</th><th className="py-1 text-right">Commission</th></tr></thead>
                <tbody>
                  {s.recentOrders.map((o, i) => (
                    <tr key={i} className="border-t border-border"><td className="py-1.5">{date(o.date)}</td><td className="py-1.5 text-right tabular-nums">{usd(o.sale)}</td><td className="py-1.5 text-right tabular-nums">{usd(o.commission)}</td></tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-muted-foreground">No orders yet. Share your link and code to get started.</p>
            )}
          </div>
          <div>
            <h2 className="mb-3 text-xl">Payouts (PayPal)</h2>
            {s.payouts.length ? (
              <table className="w-full text-sm">
                <tbody>
                  {s.payouts.map((p, i) => (
                    <tr key={i} className="border-t border-border"><td className="py-1.5">{date(p.date)}</td><td className="py-1.5 text-right tabular-nums">{usd(p.amount)}</td></tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-muted-foreground">No payouts yet.</p>
            )}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Want to rep more? See the <Link href="/collections/apparel" className="font-semibold text-teal underline underline-offset-2">full shop</Link>.
        </p>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Program numbers + terms                                           */
/* ---------------------------------------------------------------- */

export const AFFILIATE_PAYOUT_MINIMUM_USD = 25;

function useProgramSettings() {
  const program = trpc.affiliates.program.useQuery(undefined, { staleTime: 5 * 60 * 1000 });
  return program.data ?? { commissionPct: 10, discountPct: 10, cookieDays: 30 };
}

function pct(value: number) {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}

export function AffiliateTermsPage() {
  const s = useProgramSettings();
  useEffect(() => {
    setPageMeta(
      "Affiliate Program Terms | Wet Kitty Coastal",
      "The rules for the Wet Kitty Coastal affiliate program: how sales are credited, payouts, and what's not allowed."
    );
  }, []);
  return (
    <div className="min-h-screen bg-background">
      <Hero
        eyebrow="Affiliate program"
        title="Affiliate Terms"
        intro={
          <p>
            The short version of the rules for repping Wet Kitty Coastal.{" "}
            <Link href="/affiliates" className="font-semibold text-teal underline underline-offset-2">
              Back to the affiliate program
            </Link>
          </p>
        }
      />
      <section className="container max-w-4xl space-y-8 py-10 text-muted-foreground md:py-14">
        <div>
          <h2 className="mb-2 text-2xl text-foreground">How sales are credited</h2>
          <p>
            A sale counts for you when a shopper buys within {s.cookieDays} days of clicking your referral link, or
            whenever your promo code is used at checkout. Your commission is {pct(s.commissionPct)} of the order subtotal
            after the {pct(s.discountPct)} discount, not counting shipping or tax.
          </p>
        </div>
        <div>
          <h2 className="mb-2 text-2xl text-foreground">Payouts</h2>
          <p>
            Payouts go out monthly by PayPal once your balance reaches at least ${AFFILIATE_PAYOUT_MINIMUM_USD}. A
            balance under ${AFFILIATE_PAYOUT_MINIMUM_USD} carries over to the next month.
          </p>
        </div>
        <div>
          <h2 className="mb-2 text-2xl text-foreground">What&apos;s not allowed</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>No self-referrals, and no buying with your own code or link.</li>
            <li>No spam, and no paid search ads on the Wet Kitty Coastal brand name.</li>
          </ul>
        </div>
        <div>
          <h2 className="mb-2 text-2xl text-foreground">Refunds and returns</h2>
          <p>Commissions are reversed on refunds and returns.</p>
        </div>
        <div>
          <h2 className="mb-2 text-2xl text-foreground">Accounts and changes</h2>
          <p>
            We review every application by hand, and we can approve, decline or end any affiliate account. These terms
            can change. Questions? Email <EmailLink />.
          </p>
        </div>
      </section>
    </div>
  );
}
