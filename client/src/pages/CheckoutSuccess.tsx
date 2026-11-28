import { useEffect } from "react";
import { Link, useSearch } from "wouter";
import { AlertCircle, CheckCircle2, Mail, PackageCheck } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { trpc } from "@/lib/trpc";
import { trackPurchase } from "@/lib/analytics";
import { setPageMeta } from "@/const";
import { EmailLink } from "./Info";

const SESSION_ID = /^cs_(live|test)_[A-Za-z0-9]{10,200}$/;

export default function CheckoutSuccess() {
  const { clearCart } = useCart();
  const search = useSearch();
  const sessionId = new URLSearchParams(search).get("session_id") ?? "";
  const valid = SESSION_ID.test(sessionId);

  useEffect(() => {
    setPageMeta("Order status | Wet Kitty Coastal", "Wet Kitty Coastal order status.");
  }, []);

  const { data, isLoading, isError, refetch } =
    trpc.commerce.checkout.session.useQuery(
      { sessionId },
      { enabled: valid, staleTime: Infinity, retry: 2 }
    );
  const paid = Boolean(data && data.found && data.paid);

  useEffect(() => {
    if (!paid || !data || !data.found) return;
    clearCart();
    trackPurchase({
      transactionId: data.transactionId,
      currency: data.currency,
      value: data.value,
      shipping: data.shipping,
      tax: data.tax,
      items: data.items,
    });
  }, [paid, data, clearCart]);

  if (valid && isLoading) {
    return (
      <Shell>
        <p className="eyebrow mb-3 block">One moment</p>
        <h1 className="mb-4 text-3xl md:text-4xl">Checking your order…</h1>
        <p className="text-muted-foreground">We&apos;re confirming your payment with Stripe.</p>
      </Shell>
    );
  }

  if (!paid) {
    return (
      <Shell>
        <AlertCircle className="mx-auto mb-6 h-12 w-12 text-muted-foreground" />
        <span className="eyebrow mb-3 block">Order status</span>
        <h1 className="mb-4 text-3xl md:text-4xl">
          {valid && !isError ? "We couldn't confirm a payment yet." : "We couldn't find that order."}
        </h1>
        <p className="mx-auto mb-8 max-w-lg text-muted-foreground">
          {valid && !isError
            ? "Your payment hasn't shown up as complete. If you finished checkout, Stripe will email your receipt. Nothing was charged if checkout wasn't completed."
            : "This page confirms orders right after checkout. If you placed an order, check your email for the Stripe receipt."}{" "}
          Questions? Email <EmailLink />.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {valid ? (
            <button type="button" className="btn btn-primary" onClick={() => refetch()}>
              Check again
            </button>
          ) : null}
          <Link href="/cart" className="btn">
            Back to cart
          </Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <CheckCircle2 className="mx-auto mb-6 h-14 w-14 text-teal" />
      <span className="eyebrow mb-3 block">Payment received</span>
      <h1 className="mb-4 text-3xl md:text-5xl">Your Wet Kitty gear is on the way.</h1>
      <p className="mx-auto mb-8 max-w-lg text-muted-foreground">
        Stripe has securely processed your payment. Your order is now being made and will ship as soon as it&apos;s ready.
      </p>
      <div className="mb-8 grid gap-3 text-left sm:grid-cols-2">
        <div className="rounded-xl bg-muted/60 p-4">
          <Mail className="mb-2 h-5 w-5 text-teal" />
          <strong className="block">Check your email</strong>
          <span className="text-sm text-muted-foreground">Stripe will send your payment receipt.</span>
        </div>
        <div className="rounded-xl bg-muted/60 p-4">
          <PackageCheck className="mb-2 h-5 w-5 text-teal" />
          <strong className="block">Made to order</strong>
          <span className="text-sm text-muted-foreground">Each piece is printed for you, then shipped.</span>
        </div>
      </div>
      <p className="mb-8 text-sm text-muted-foreground">
        Most orders arrive in about 5–12 business days. Questions? Email <EmailLink />.
      </p>
      <Link href="/collections/apparel" className="btn btn-primary">
        Keep Shopping
      </Link>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[70vh] bg-background">
      <section className="container py-16 md:py-24">
        <div className="mx-auto max-w-2xl rounded-3xl border border-border bg-card p-8 text-center shadow-sm md:p-12">
          {children}
        </div>
      </section>
    </div>
  );
}
