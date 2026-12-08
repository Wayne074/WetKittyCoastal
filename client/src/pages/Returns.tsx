import { useEffect } from "react";
import { Link } from "wouter";
import { setPageMeta } from "@/const";
import { EmailLink } from "./Info";

export default function ReturnsPage() {
  useEffect(() => setPageMeta("Returns | Wet Kitty Coastal", "Returns and order help for Wet Kitty Coastal gear, including damaged or misprinted items."), []);
  return (
    <div className="min-h-screen bg-background">
      <section className="border-b border-border/60 bg-card">
        <div className="container max-w-4xl py-12 md:py-16">
          <span className="eyebrow mb-3 block">Order support</span>
          <h1 className="text-3xl md:text-5xl">Returns &amp; Problem Orders</h1>
          <p className="mt-4 max-w-2xl text-muted-foreground">If something isn&apos;t right with your order, we&apos;ll help.</p>
        </div>
      </section>

      <section className="container max-w-4xl space-y-10 py-10 md:py-14">
        <div>
          <h2 className="mb-3 text-2xl">Problem with an order?</h2>
          <p className="text-muted-foreground">Email <EmailLink /> with your order number, a short description of the problem, and clear photos, and we&apos;ll take a look.</p>
        </div>

        <div>
          <h2 className="mb-3 text-2xl">Damaged or misprinted items</h2>
          <p className="text-muted-foreground">If your item arrives damaged, misprinted, or isn&apos;t what you ordered, email <EmailLink /> with your order number and clear photos of the problem, and we&apos;ll take a look.</p>
        </div>

        <div>
          <h2 className="mb-3 text-2xl">Size and change-of-mind returns</h2>
          <p className="text-muted-foreground">Returns and exchanges are not accepted for buyer&apos;s remorse, choosing the wrong size or color, or changing your mind after delivery. Please check the product details and the <Link href="/size-guide" className="font-semibold text-teal underline underline-offset-2">Size Guide</Link> before ordering.</p>
        </div>

        <div>
          <h2 className="mb-3 text-2xl">Address problems</h2>
          <p className="text-muted-foreground">If you entered the wrong delivery address, contact us immediately. We may be able to correct it before shipment. Once an order has shipped, it may not be possible to reroute it, and reshipping charges may apply.</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="mb-2 text-xl">Need help with an order?</h2>
          <p className="mb-5 text-muted-foreground">Have your order number and photos ready.</p>
          <p className="text-sm">Email <EmailLink /></p>
        </div>
      </section>
    </div>
  );
}
