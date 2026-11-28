import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { WaveSeparator } from "@/components/brand";
import { trpc } from "@/lib/trpc";
import { SUPPORT_EMAIL, setPageMeta } from "@/const";

/** Newsletter signup and social links. (Old crew/membership copy removed.) */
export default function Community() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setPageMeta(
      "Newsletter | Wet Kitty Coastal",
      "Get new Wet Kitty Coastal drops by email, and follow along on Instagram and TikTok."
    );
  }, []);

  const subscribeMutation = trpc.features.newsletter.subscribe.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setEmail("");
    },
    onError: () => {
      toast.error(`Signup didn't go through. Try again, or email ${SUPPORT_EMAIL}.`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    subscribeMutation.mutate({ email, source: "newsletter-page" });
  };

  return (
    <div className="min-h-screen">
      <section className="relative flex min-h-[45vh] items-center overflow-hidden">
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(160deg, #040a0e 0%, #0a2530 30%, #0d3a4a 50%, #0a2530 70%, #040a0e 100%)" }}
        />
        <div className="container relative z-10 py-20 text-center">
          <span className="mb-4 block text-[11px] font-bold uppercase tracking-[0.25em]" style={{ color: "var(--sea)" }}>
            Newsletter
          </span>
          <h1 className="mb-4 text-4xl font-bold text-white md:text-6xl" style={{ fontFamily: "var(--font-editorial)", lineHeight: 1.1 }}>
            Get New Drops by Email
          </h1>
          <p className="mx-auto mb-10 max-w-2xl text-lg" style={{ color: "rgba(255, 250, 240, 0.8)" }}>
            Be the first to know when new designs drop. Just new gear, no spam. Unsubscribe anytime.
          </p>

          {!submitted ? (
            <form onSubmit={handleSubmit} className="mx-auto flex max-w-md flex-col gap-3 sm:flex-row">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                placeholder="Your email address"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="flex-1 rounded-full border border-white/20 bg-white/10 px-5 py-3 text-base text-white placeholder:text-white/60 focus:border-white/60 focus:outline-none"
              />
              <button type="submit" disabled={subscribeMutation.isPending} className="btn btn-primary whitespace-nowrap">
                <Mail className="mr-2 h-4 w-4" aria-hidden="true" />
                {subscribeMutation.isPending ? "Sending…" : "Sign Up"}
              </button>
            </form>
          ) : (
            <p
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
              style={{ background: "rgba(21, 154, 153, 0.2)", color: "#f6efe4" }}
              role="status"
            >
              You&apos;re on the list. We&apos;ll email you when new designs drop.
            </p>
          )}
        </div>
      </section>

      <WaveSeparator />

      <section className="section">
        <div className="container max-w-2xl text-center">
          <h2 className="display-md mb-4 text-foreground">Follow the Tide</h2>
          <p className="mb-6 text-muted-foreground">New designs, behind the scenes, and the Gulf Coast.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a className="btn btn-primary" href="https://www.instagram.com/wetkittycoastal" target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
            <a className="btn btn-primary" href="https://www.tiktok.com/@wetkittycoastal" target="_blank" rel="noopener noreferrer">
              TikTok
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
