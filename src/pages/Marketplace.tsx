import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { usePublicListings, type Filters } from "@/components/marketplace/useMarketplace";
import { ListingCard, inputCls, btnPrimary, btnOutline } from "@/components/marketplace/ui";
import { DISCLAIMER, MATERIALS, US_STATES } from "@/lib/marketplace";

const KEYS = ["type", "material", "alloy", "state", "pmin", "pmax", "qmin", "q"] as const;

const Marketplace = () => {
  const [params, setParams] = useSearchParams();
  const f = Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? ""])) as Filters;
  const set = (k: keyof Filters, v: string) =>
    setParams((prev) => { const n = new URLSearchParams(prev); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true });
  const { data, isLoading, isFetching, error, refetch } = usePublicListings(f);
  const active = KEYS.some((k) => f[k]);

  return (
    <div className="min-h-screen bg-secondary">
      <Helmet>
        <title>B2B Aluminum Marketplace: Scrap, Ingot & Sow | Birch Aluminum</title>
        <meta name="description" content="Verified U.S. businesses post buy requests and sell offers for aluminum scrap, ingots and sows. Filter by material, alloy, price, quantity and state." />
        <link rel="canonical" href="https://birchaluminum.com/marketplace" />
        <meta property="og:title" content="B2B Aluminum Marketplace | Birch Aluminum" />
        <meta property="og:description" content="Buy requests and sell offers for aluminum scrap, ingots and sows from verified U.S. businesses." />
        <meta property="og:url" content="https://birchaluminum.com/marketplace" />
        <meta property="og:type" content="website" />
      </Helmet>
      <Navigation />
      <header className="bg-primary text-primary-foreground">
        <div className="container mx-auto flex flex-wrap items-end justify-between gap-6 px-5 py-10 sm:px-6 sm:py-14">
          <div className="max-w-2xl">
            <p className="text-minimal text-brand">B2B Aluminum Marketplace</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-5xl">Buy and sell aluminum scrap, ingot and sow.</h1>
            <p className="mt-3 text-sm text-primary-foreground/70 sm:text-base">
              For verified U.S. businesses only. Every business and every listing is reviewed by an administrator before it appears here.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/marketplace/account" className={btnPrimary}>Post a listing</Link>
            <Link to="/marketplace/account" className="border border-primary-foreground/50 px-5 py-2.5 text-xs font-bold uppercase tracking-wider hover:border-brand hover:text-brand">Register your business</Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto space-y-6 px-4 py-6 sm:px-6">
        <section aria-labelledby="buyer-request-heading" className="border border-border bg-background p-5 sm:p-6">
          <h2 id="buyer-request-heading" className="text-lg font-bold">Buying 356/380 ingots or sows? Make your request actionable.</h2>
          <p className="mt-2 text-sm text-muted-foreground">Include these details in your buy request so potential suppliers can assess fit before discussing a quotation:</p>
          <ul className="mt-3 grid list-disc gap-2 pl-5 text-sm text-muted-foreground sm:grid-cols-2 sm:gap-x-8">
            <li>Exact alloy designation, standard and revision; identify custom chemistry limits rather than relying on a 356/380 family name.</li>
            <li>Ingot or sow format, acceptable piece weight and dimensions, and handling or unloading limits.</li>
            <li>Monthly consumption and shipment quantity with units, delivery city/state and requested timing; state who arranges freight.</li>
            <li>Required COA fields, heat/lot identification and qualification or receiving tests.</li>
          </ul>
          <nav aria-label="Buyer request preparation" className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold">
            <Link to="/marketplace/account" className="underline underline-offset-4">Prepare a buy request</Link>
            <Link to="/aluminum-coa-traceability" className="underline underline-offset-4">Review the COA and traceability checklist</Link>
            <Link to="/#products" className="underline underline-offset-4">Review Birch’s planned products</Link>
          </nav>
          <p className="mt-4 text-xs text-muted-foreground">Birch’s own production and future supply remain in development. Marketplace listings are not confirmation of Birch inventory or a supply commitment. Keep confidential specifications out of public listings; agree a suitable channel with the counterparty first.</p>
        </section>
        <section aria-label="Filters" className="border border-border bg-background p-4">
          <div className="mb-3 flex flex-wrap gap-1">
            {[["", "All listings"], ["buy", "Buy requests"], ["sell", "Sell offers"]].map(([v, label]) => (
              <button key={v} onClick={() => set("type", v)} aria-pressed={f.type === v}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${f.type === v ? "bg-foreground text-background" : "border border-border text-muted-foreground hover:text-foreground"}`}>{label}</button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            <label className="min-w-0 space-y-1 text-xs font-medium">
              <span>Search listings</span>
              <input placeholder="Keywords" value={f.q} onChange={(e) => set("q", e.target.value)} className={inputCls} />
            </label>
            <label className="min-w-0 space-y-1 text-xs font-medium">
              <span>Material</span>
              <select value={f.material} onChange={(e) => set("material", e.target.value)} className={inputCls}>
                <option value="">All materials</option>
                {Object.entries(MATERIALS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="min-w-0 space-y-1 text-xs font-medium">
              <span>Alloy</span>
              <input placeholder="e.g. A356" value={f.alloy} onChange={(e) => set("alloy", e.target.value)} className={inputCls} />
            </label>
            <label className="min-w-0 space-y-1 text-xs font-medium">
              <span>State</span>
              <select value={f.state} onChange={(e) => set("state", e.target.value)} className={inputCls}>
                <option value="">All states</option>
                {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="min-w-0 space-y-1 text-xs font-medium">
              <span>Minimum price, $/lb</span>
              <input inputMode="decimal" placeholder="No minimum" value={f.pmin} onChange={(e) => set("pmin", e.target.value)} className={inputCls} />
            </label>
            <label className="min-w-0 space-y-1 text-xs font-medium">
              <span>Maximum price, $/lb</span>
              <input inputMode="decimal" placeholder="No maximum" value={f.pmax} onChange={(e) => set("pmax", e.target.value)} className={inputCls} />
            </label>
            <label className="min-w-0 space-y-1 text-xs font-medium">
              <span>Minimum quantity, lb</span>
              <input inputMode="numeric" placeholder="No minimum" value={f.qmin} onChange={(e) => set("qmin", e.target.value)} className={inputCls} />
            </label>
          </div>
          {active && <button onClick={() => setParams({}, { replace: true })} className="mt-3 text-xs font-bold uppercase tracking-wider underline underline-offset-4">Clear filters</button>}
        </section>

        {isLoading && <p role="status" className="py-10 text-center text-sm text-muted-foreground">Loading listings…</p>}
        {error && (
          <section aria-labelledby="listing-error-heading" className="border border-border bg-background p-6 text-center" aria-busy={isFetching}>
            <h2 id="listing-error-heading" className="text-lg font-bold">Listings could not be loaded.</h2>
            <p role="status" className="mt-2 text-sm text-muted-foreground">{isFetching ? "Retrying listings…" : "Availability could not be checked. This does not mean there are no listings."}</p>
            <button type="button" onClick={() => void refetch()} disabled={isFetching} className={`${btnOutline} mt-4 disabled:cursor-wait disabled:opacity-50`}>Try loading listings again</button>
            <p className="mt-4 text-sm text-muted-foreground">While you wait, <Link to="/aluminum-coa-traceability" className="font-bold underline underline-offset-4">prepare your alloy, volume and COA requirements</Link>.</p>
          </section>
        )}
        {!error && data && data.listings.length === 0 && (
          <div className="border border-border bg-background p-10 text-center">
            <p className="text-lg font-bold">{active ? "No listings match these filters." : "No listings published yet."}</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              {active ? "Try widening your search." : "Register your business to post the first buy request or sell offer."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {active && <button type="button" onClick={() => setParams({}, { replace: true })} className={btnOutline}>Show all listings</button>}
              <Link to="/marketplace/account" className={btnOutline}>Prepare a buy request or sell offer</Link>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">Businesses and listings require administrator approval before publication. A request does not confirm Birch inventory or future supply.</p>
          </div>
        )}
        {data && data.listings.length > 0 && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{data.listings.length} listing{data.listings.length === 1 ? "" : "s"}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.listings.map((l) => <ListingCard key={l.id} l={l} thumb={data.thumbs.get(l.id)} />)}
            </div>
          </>
        )}

        <p className="border border-border bg-background p-4 text-xs text-muted-foreground"><b className="text-foreground">Disclaimer.</b> {DISCLAIMER}</p>
      </main>
      <Footer />
    </div>
  );
};

export default Marketplace;
