import { useEffect, type ReactNode } from "react";
import { Link } from "wouter";
import { SUPPORT_EMAIL, SHIPPING_SUMMARY, setPageMeta } from "@/const";

function InfoPage({ eyebrow, title, intro, meta, children }: { eyebrow: string; title: string; intro: string; meta: string; children: ReactNode }) {
  useEffect(() => {
    setPageMeta(`${title} | Wet Kitty Coastal`, meta);
  }, [title, meta]);
  return (
    <div className="min-h-screen bg-background">
      <section className="border-b border-border/60 bg-card">
        <div className="container max-w-4xl py-12 md:py-16">
          <span className="eyebrow mb-3 block">{eyebrow}</span>
          <h1 className="text-3xl md:text-5xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-muted-foreground">{intro}</p>
        </div>
      </section>
      <section className="container max-w-4xl space-y-10 py-10 md:py-14">{children}</section>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 text-2xl">{title}</h2>
      <div className="space-y-3 text-muted-foreground">{children}</div>
    </div>
  );
}

export function EmailLink() {
  return (
    <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-teal underline underline-offset-2">
      {SUPPORT_EMAIL}
    </a>
  );
}

export function AboutPage() {
  return (
    <InfoPage eyebrow="OUR STORY" title="ABOUT WET KITTY COASTAL" meta="Stay Salty. Ride Free. Life’s Better Wet." intro="Stay Salty. Ride Free. Life’s Better Wet.">
      <Block title="BORN ON THE COAST">
        <p>Wet Kitty Coastal was born in Panama City Beach, Florida — where boats, bikes, beach days and late nights are all part of the same life. We wanted a brand that actually belonged here. Not another souvenir shirt. Not another generic beach logo. Something built around the people who live for the water, the road, and whatever happens after sunset.</p>
      </Block>
      <Block title="ONE MORE SHOT">
        <p>Wet Kitty didn’t start with investors, a big company, or a safety net. It started with an idea and one guy trying to build something from the ground up when starting over was the only direction left to go.</p>
        <p>This is one more shot at building something that matters — a real brand from Panama City Beach that can grow far beyond it. Every order, every shirt in the wild, and every person who tells somebody about Wet Kitty becomes part of that story.</p>
      </Block>
      <Block title="MORE THAN A SHIRT">
        <p>Wet Kitty is about the life around the clothes. Boats tied up at the sandbar. Motorcycles headed toward the coast. Trucks, fishing, beach bars, bonfires, good friends and weekends that run longer than planned.</p>
        <p>Beach people and bike people may look like different crowds, but around here they end up watching the same sunset.</p>
        <p>Same sand. Different breed.</p>
      </Block>
      <Block title="MADE TO ORDER">
        <p>Most Wet Kitty apparel is made when you order it instead of sitting in a warehouse waiting to be sold. That lets us build the brand without filling shelves with leftovers and keeps the focus on creating designs people actually want to wear.</p>
      </Block>
    </InfoPage>
  );
}

export function ShippingPage() {
  return (
    <InfoPage eyebrow="Order info" title="Shipping" meta={SHIPPING_SUMMARY} intro={SHIPPING_SUMMARY}>
      <Block title="Rates">
        <p><strong className="text-foreground">$5.99</strong> flat-rate standard shipping.</p>
        <p><strong className="text-foreground">Free</strong> standard shipping on orders over $100.</p>
        <p>Shipping is shown before you pay at checkout.</p>
      </Block>
      <Block title="Timing">
        <p>Each item is made to order. Most orders arrive in about 5–12 business days from when you order.</p>
        <p>You&apos;ll get an email with tracking when your order ships.</p>
      </Block>
      <Block title="Questions?">
        <p>Email us at <EmailLink />.</p>
      </Block>
    </InfoPage>
  );
}

export function FaqPage() {
  const faqs: [string, ReactNode][] = [
    ["How much is shipping?", <>$5.99 flat, and free on orders over $100. See <Link href="/shipping" className="font-semibold text-teal underline underline-offset-2">Shipping</Link>.</>],
    ["How long will my order take?", "Everything is made to order. Most orders arrive in about 5–12 business days."],
    ["How do the tees and hoodies fit?", <>Our tees and hoodies are a classic, relaxed fit. The women&apos;s tees, raglan baby tees and crop tanks are a closer, fitted cut. If you&apos;re between sizes, size up. Measurements are in the <Link href="/size-guide" className="font-semibold text-teal underline underline-offset-2">Size Guide</Link>.</>],
    ["How should I wash my gear?", "Wash inside out in cold water and tumble dry low or hang dry. Don't iron directly on the print."],
    ["Can I return or exchange an item?", <>Because every item is made just for you, we can&apos;t take returns for a change of mind or the wrong size. If something is wrong with your order, email <EmailLink /> with your order number and photos. See <Link href="/returns" className="font-semibold text-teal underline underline-offset-2">Returns</Link>.</>],
    ["How do I contact you?", <>Email <EmailLink />.</>],
  ];
  return (
    <InfoPage eyebrow="Help" title="FAQ" meta="Answers about Wet Kitty Coastal shipping, sizing, care, returns and contact." intro="Quick answers to the questions we get the most.">
      {faqs.map(([q, a]) => (
        <Block key={q} title={q}><p>{a}</p></Block>
      ))}
    </InfoPage>
  );
}

export function ContactPage() {
  return (
    <InfoPage eyebrow="Get in touch" title="Contact" meta={`Contact Wet Kitty Coastal at ${SUPPORT_EMAIL}.`} intro="Questions, order help, or just want to say hey? Send us an email.">
      <Block title="Email">
        <p className="text-lg"><EmailLink /></p>
        <p>For order help, include your order number and, if something looks wrong, a few clear photos.</p>
      </Block>
    </InfoPage>
  );
}

const UPDATED = "November 28, 2026";

export function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="Legal"
      title="Privacy Policy"
      meta="How Wet Kitty Coastal collects, uses and shares information when you shop at wetkittycoastal.com."
      intro={`How Wet Kitty Coastal handles your information when you visit or shop at wetkittycoastal.com. Last updated ${UPDATED}.`}
    >
      <Block title="Who we are">
        <p>
          This site is run by Wet Kitty Coastal. Questions about your information: <EmailLink />.
        </p>
      </Block>
      <Block title="What we collect">
        <p>
          <strong className="text-foreground">Orders.</strong> Checkout is hosted by Stripe. When you place an order, Stripe collects your name, email, phone number, shipping address and payment details so the order can be paid for, made and shipped. We receive your order details and contact and shipping information. We never see or store your full card number.
        </p>
        <p>
          <strong className="text-foreground">Email signup.</strong> If you sign up for new-drop emails on the homepage or newsletter page, we keep your email address to send you those emails. You can unsubscribe at any time by emailing <EmailLink />.
        </p>
        <p>
          <strong className="text-foreground">Messages.</strong> If you email us, we keep your message and anything you include (such as an order number or photos) so we can help you.
        </p>
        <p>
          <strong className="text-foreground">Your cart.</strong> Your shopping bag is saved in your browser&apos;s local storage so it&apos;s still there when you come back on the same device.
        </p>
      </Block>
      <Block title="Analytics and cookies">
        <p>
          We use Google Analytics to understand how people find and use the shop: pages viewed, products viewed, items added to the cart, checkouts started and completed purchases (order total and items, not your name or card). Google Analytics uses cookies and collects details such as your device, browser and approximate location.
        </p>
        <p>
          You can block analytics cookies in your browser settings or with Google&apos;s opt-out add-on at tools.google.com/dlpage/gaoptout. We don&apos;t run advertising pixels on this site.
        </p>
      </Block>
      <Block title="How we use it">
        <p>To process, make and ship your order; to answer your questions; to send new-drop emails if you signed up; and to keep the shop working and improve it.</p>
      </Block>
      <Block title="Who we share it with">
        <p>
          We share information only with the companies that help us run the shop: Stripe (payments), our print and fulfillment partner and shipping carriers (the items, your name and your delivery address, so your order can be made and delivered), and Google (analytics). We may also share information when required by law.
        </p>
        <p>We do not sell your personal information.</p>
      </Block>
      <Block title="How long we keep it">
        <p>
          We keep order records for as long as we need them to fulfill orders, help with order problems, and meet tax, accounting and legal requirements. We keep your signup email until you unsubscribe.
        </p>
      </Block>
      <Block title="Your choices">
        <p>
          You can ask us to access, correct or delete your personal information, or to stop sending you emails, by writing to <EmailLink />. We&apos;ll respond as required by applicable law.
        </p>
      </Block>
      <Block title="Children">
        <p>This shop is not directed to children under 13, and we don&apos;t knowingly collect their information.</p>
      </Block>
      <Block title="Changes">
        <p>If we change this policy, we&apos;ll post the new version here with a new date.</p>
      </Block>
    </InfoPage>
  );
}

export function TermsPage() {
  return (
    <InfoPage
      eyebrow="Legal"
      title="Terms of Service"
      meta="Terms for shopping Wet Kitty Coastal made-to-order apparel at wetkittycoastal.com."
      intro={`These terms apply when you use wetkittycoastal.com or buy from Wet Kitty Coastal. Last updated ${UPDATED}.`}
    >
      <Block title="Who you're buying from">
        <p>
          You are buying from Wet Kitty Coastal. Questions or order help: <EmailLink />.
        </p>
      </Block>
      <Block title="Made-to-order apparel">
        <p>
          Tees, hoodies, hats and other gear are printed when you order them. They aren&apos;t sitting in a warehouse, which is why a change of mind or the wrong size isn&apos;t a normal return. Please check the product details and the{" "}
          <Link href="/size-guide" className="font-semibold text-teal underline underline-offset-2">Size Guide</Link> before you order. See{" "}
          <Link href="/returns" className="font-semibold text-teal underline underline-offset-2">Returns</Link> for details.
        </p>
        <p>
          If something arrives damaged, misprinted, or not what you ordered, email <EmailLink /> with your order number and clear photos.
        </p>
        <p>
          Product photos are digital mockups. Colors and print placement can look slightly different in person and from screen to screen.
        </p>
      </Block>
      <Block title="Prices and payment">
        <p>
          Prices are in US dollars. Checkout is hosted by Stripe, and we don&apos;t store your full card number. Shipping is shown before you pay (see{" "}
          <Link href="/shipping" className="font-semibold text-teal underline underline-offset-2">Shipping</Link>), and any applicable sales tax is calculated at checkout.
        </p>
        <p>
          If a product is listed with an obvious error, or an item can&apos;t be made, we may cancel the order and will contact you by email.
        </p>
      </Block>
      <Block title="Shipping and delivery">
        <p>
          We currently ship to addresses in the United States. Most orders arrive in about 5–12 business days from when you order. Delivery times are estimates, not guarantees. You&apos;ll get tracking by email when your order ships. If you enter the wrong address, contact us right away.
        </p>
      </Block>
      <Block title="Our designs">
        <p>
          The Wet Kitty Coastal name, logos, designs, photos and text on this site belong to Wet Kitty Coastal. Please don&apos;t copy or reuse them without our written permission.
        </p>
      </Block>
      <Block title="Using the site">
        <p>Please don&apos;t misuse the site, interfere with how it works, or use it for anything unlawful.</p>
      </Block>
      <Block title="Changes and contact">
        <p>
          We may update these terms. The version posted here, with its date, applies to orders placed after it is posted. Questions: <EmailLink />.
        </p>
      </Block>
    </InfoPage>
  );
}
