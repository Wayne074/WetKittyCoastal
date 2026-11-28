import { useEffect, useMemo, useState } from "react";
import { useSearch } from "wouter";
import { Search as SearchIcon } from "lucide-react";
import { setPageMeta } from "@/const";
import { trpc } from "@/lib/trpc";
import { PostcardProductCard } from "@/components/brand";
import { cardImageUrls } from "@shared/commerce/featured";

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export default function SearchPage() {
  const search = useSearch();
  const initial = new URLSearchParams(search).get("q") ?? "";
  const [query, setQuery] = useState(initial);
  useEffect(() => setQuery(initial), [initial]);
  useEffect(() => {
    setPageMeta("Search | Wet Kitty Coastal", "Search Wet Kitty Coastal tees, hoodies, women's pieces and accessories.");
  }, []);

  const { data: products = [], isLoading, isError, refetch } =
    trpc.commerce.products.summary.useQuery({ first: 100 });

  const results = useMemo(() => {
    const terms = normalize(query).split(" ").filter(Boolean);
    if (!terms.length) return [];
    return products.filter(product => {
      const haystack = normalize(
        [product.title, product.productType ?? "", ...product.tags, ...product.colors].join(" ")
      );
      return terms.every(term => haystack.includes(term.replace(/s$/, "")));
    });
  }, [products, query]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const url = new URL(window.location.href);
    url.searchParams.set("q", query);
    window.history.replaceState(null, "", url.pathname + url.search);
  };

  return (
    <div className="min-h-screen bg-background">
      <section className="border-b border-border/60 bg-card">
        <div className="container max-w-4xl py-10 md:py-14">
          <h1 className="text-3xl md:text-5xl mb-6">Search</h1>
          <form onSubmit={submit} role="search" className="flex items-center gap-2 rounded-xl border border-border bg-background px-3">
            <SearchIcon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Try “hoodie”, “Yacht”, “women's tee”"
              aria-label="Search products"
              className="h-12 flex-1 bg-transparent text-base outline-none"
            />
          </form>
        </div>
      </section>
      <section className="container py-8 md:py-12">
        {isLoading ? (
          <p className="text-muted-foreground">Loading products…</p>
        ) : isError ? (
          <div>
            <p className="mb-4 text-muted-foreground">Search couldn&apos;t load the products.</p>
            <button type="button" className="btn btn-primary" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        ) : !query.trim() ? (
          <p className="text-muted-foreground">Type a design, product or color.</p>
        ) : results.length === 0 ? (
          <p className="text-muted-foreground">No products match “{query}”.</p>
        ) : (
          <>
            <p className="mb-5 text-sm text-muted-foreground" aria-live="polite">
              {results.length} {results.length === 1 ? "result" : "results"}
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {results.map((product, index) => (
                <PostcardProductCard
                  key={product.id}
                  handle={product.handle}
                  title={product.title}
                  price={product.price.amount}
                  compareAtPrice={product.compareAtPrice?.amount ?? undefined}
                  imageUrls={cardImageUrls(product.images, index)}
                  eager={index < 4}
                  tags={product.tags}
                />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
