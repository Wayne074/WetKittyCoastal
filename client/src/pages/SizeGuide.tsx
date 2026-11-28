import { useEffect } from "react";
import { Link } from "wouter";
import { setPageMeta } from "@/const";
import { SIZE_GUIDE } from "@shared/commerce/sizeGuide";
import { EmailLink } from "./Info";

export default function SizeGuidePage() {
  useEffect(() => {
    setPageMeta(
      "Size Guide | Wet Kitty Coastal",
      "Measurements in inches for Wet Kitty Coastal tees, women's tees, raglan baby tees, crop tanks, hoodies, zip hoodies, the letterman jacket and the skater dress."
    );
    const hash = window.location.hash.slice(1);
    if (hash) {
      requestAnimationFrame(() =>
        document.getElementById(hash)?.scrollIntoView({ block: "start" })
      );
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <section className="border-b border-border/60 bg-card">
        <div className="container max-w-4xl py-12 md:py-16">
          <span className="eyebrow mb-3 block">Fit help</span>
          <h1 className="text-3xl md:text-5xl">Size Guide</h1>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            All measurements are in inches and taken on the garment laid flat,
            unless noted. Chest width is measured armpit to armpit, so double
            it for the full chest. Measurements can vary by up to about 1&ndash;2
            inches. Compare with a shirt you already like, and if you&apos;re
            between sizes, size up.
          </p>
          <nav className="mt-6 flex flex-wrap gap-2" aria-label="Jump to a product type">
            {SIZE_GUIDE.map(table => (
              <a
                key={table.key}
                href={`#${table.key}`}
                className="rounded-full border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
              >
                {table.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section className="container max-w-4xl space-y-12 py-10 md:py-14">
        {SIZE_GUIDE.map(table => (
          <div key={table.key} id={table.key} className="scroll-mt-24">
            <h2 className="mb-2 text-2xl">{table.label}</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              {table.kind === "body"
                ? "Body measurements: measure yourself and pick the size that matches."
                : "Garment measurements, laid flat."}
            </p>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[480px] text-sm">
                <caption className="sr-only">{table.label} measurements in inches</caption>
                <thead className="bg-muted/60">
                  <tr>
                    <th scope="col" className="px-3 py-2 text-left font-semibold">
                      Inches
                    </th>
                    {table.sizes.map(size => (
                      <th key={size} scope="col" className="px-3 py-2 text-center font-semibold">
                        {size}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map(row => (
                    <tr key={row.label} className="border-t border-border">
                      <th scope="row" className="px-3 py-2 text-left font-medium">
                        {row.label}
                      </th>
                      {row.values.map((value, i) => (
                        <td key={table.sizes[i]} className="px-3 py-2 text-center tabular-nums">
                          {value || "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="mb-2 text-xl">Still not sure?</h2>
          <p className="text-muted-foreground">
            Email <EmailLink /> with the item and your usual size and we&apos;ll help
            you pick. Because every piece is made to order, please check sizing
            before you order (see{" "}
            <Link href="/returns" className="font-semibold text-teal underline underline-offset-2">
              Returns
            </Link>
            ).
          </p>
        </div>
      </section>
    </div>
  );
}
