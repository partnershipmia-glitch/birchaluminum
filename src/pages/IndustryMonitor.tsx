import { useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import PriceTicker from "@/components/monitor/PriceTicker";
import FacilityMap from "@/components/monitor/FacilityMap";
import NewsFeed, { CATEGORIES } from "@/components/monitor/NewsFeed";
import PricePanel from "@/components/monitor/PricePanel";
import { useSessionUser, displayName, signInWithGoogle } from "@/components/monitor/useSession";

const IndustryMonitor = () => {
  const [category, setCategory] = useState("All");
  const { user, isAdmin } = useSessionUser();

  return (
    <div className="min-h-screen bg-secondary">
      <Helmet>
        <title>Aluminum & Scrap Market Monitor for Buyers | Birch Aluminum</title>
        <meta name="description" content="Review aluminum and scrap market context, then prepare a future 356/380 ingot or sow inquiry with chemistry, monthly volume, delivery and COA requirements." />
        <link rel="canonical" href="https://birchaluminum.com/industry-monitor" />
        <meta property="og:title" content="Aluminum & Scrap Market Monitor for Buyers | Birch Aluminum" />
        <meta property="og:description" content="Aluminum market context and a practical checklist for planned 356/380 ingot and sow supply discussions." />
        <meta property="og:url" content="https://birchaluminum.com/industry-monitor" />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Aluminum & Scrap Market Monitor for Buyers",
          url: "https://birchaluminum.com/industry-monitor",
          description: "Aluminum and scrap market context for future secondary aluminum supply discussions.",
          isPartOf: { "@type": "WebSite", name: "Birch Aluminum", url: "https://birchaluminum.com/" },
        })}</script>
      </Helmet>
      <Navigation />
      <PriceTicker />
      <main className="container mx-auto space-y-6 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-minimal text-foreground !font-bold">Industry Monitor</p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">Aluminum, scrap & critical minerals.</h1>
          </div>
          <div className="flex items-center gap-3 text-xs">
            {user ? <span className="text-muted-foreground">Signed in as <b className="text-foreground">{displayName(user)}</b></span>
              : <button onClick={signInWithGoogle} className="border border-foreground px-3 py-1.5 font-bold uppercase tracking-wider hover:bg-foreground hover:text-background">Sign in with Google</button>}
            {isAdmin && <Link to="/industry-monitor/admin" className="bg-brand px-3 py-1.5 font-bold uppercase tracking-wider text-primary">Enter prices</Link>}
          </div>
        </div>

        <section aria-labelledby="buyer-supply-heading" className="border border-border bg-background p-5 sm:p-6">
          <h2 id="buyer-supply-heading" className="text-xl font-bold">Planning 356 or 380 ingot / sow purchases?</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Turn market research into a useful qualification discussion. Birch is developing planned secondary
            aluminum supply in Decatur, Alabama; production and shipment availability are not confirmed.
          </p>
          <ul className="mt-3 grid list-disc gap-2 pl-5 text-sm sm:grid-cols-2">
            <li>Alloy designation and governing specification, or custom chemistry limits.</li>
            <li>Ingot or sow format, handling limits and monthly volume in lb/month.</li>
            <li>Delivery destination, receiving requirements and requested timing.</li>
            <li>Required COA fields, heat / lot traceability and qualification tests.</li>
          </ul>
          <p className="mt-3 max-w-3xl text-sm text-muted-foreground">
            For a public buy request, share only non-confidential alloy, format, approximate volume and
            delivery-region needs. Keep proprietary chemistry limits, drawings and controlled specifications
            out of listing descriptions and photos; agree a confidential channel for technical review first.
            Businesses and listings require administrator approval before publication. A request is not a
            Birch quotation or supply commitment.
          </p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-bold">
            <Link to="/marketplace/account" className="underline underline-offset-4">Prepare a future-supply buy request</Link>
            <Link to="/#products" className="underline underline-offset-4">Review target alloys and product forms</Link>
            <Link to="/aluminum-coa-traceability" className="underline underline-offset-4">Check COA and traceability requirements</Link>
          </div>
          <p className="mt-4 max-w-3xl text-xs text-muted-foreground">
            Market indicators are not Birch prices or offers. Scrap comparisons require matching grade,
            region, currency, units and source date. A US Midwest premium is an addition to a base price,
            not a total aluminum price; Midwest Metals in Ontario is a separate local scrap buyer.
            Check each source date: a page visit does not confirm a fresh quote.
          </p>
        </section>

        <FacilityMap />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[200px_minmax(0,1fr)_340px]">
          <aside>
            <section className="border border-border bg-background">
              <h2 className="border-b border-border p-4 text-sm font-bold uppercase tracking-wider">Filters</h2>
              <div className="flex flex-wrap gap-1 p-3 lg:flex-col">
                {CATEGORIES.map((c) => (
                  <button key={c} onClick={() => setCategory(c)} className={`px-3 py-2 text-left text-xs font-bold uppercase tracking-wider ${category === c ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>{c}</button>
                ))}
              </div>
            </section>
          </aside>
          <NewsFeed category={category} />
          <div><PricePanel /></div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default IndustryMonitor;
