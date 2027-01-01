import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { toast } from "sonner";
import { FileText } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useListing, useListingFiles } from "@/components/marketplace/useMarketplace";
import { TypeBadge, Verified, btnDark, btnOutline, inputCls } from "@/components/marketplace/ui";
import { useSessionUser } from "@/components/monitor/useSession";
import { DISCLAIMER, MATERIALS, TYPES, fmtDate, fmtPricePerLb, fmtQty, isLive, listingStatus } from "@/lib/marketplace";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div className="flex justify-between gap-4 border-b border-border/60 py-2.5 text-sm"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-bold">{v}</dd></div>
);

const MarketplaceListing = () => {
  const { id } = useParams();
  const valid = !!id && UUID.test(id);
  const { user } = useSessionUser();
  const { data: l, isLoading, isFetching, error, refetch } = useListing(valid ? id : undefined);
  const { data: files = [] } = useListingFiles(l?.id);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const report = async () => {
    if (!user || !l) return;
    const text = reason.trim();
    if (text.length < 5) return toast.error("Please describe the problem in a few words.");
    setBusy(true);
    const { error } = await supabase.from("marketplace_reports").insert({ listing_id: l.id, user_id: user.id, reason: text.slice(0, 1000) });
    setBusy(false);
    if (error) return toast.error(error.code === "23505" ? "You have already reported this listing." : "The report could not be sent.");
    toast.success("Report sent to the administrator.");
    setReporting(false); setReason("");
  };

  const photos = files.filter((f) => f.kind === "photo" && f.url);
  const docs = files.filter((f) => f.kind === "document" && f.url);

  return (
    <div className="min-h-screen bg-secondary">
      <Helmet>
        <title>{l ? `${TYPES[l.type as keyof typeof TYPES]}: ${MATERIALS[l.material as keyof typeof MATERIALS]}${l.alloy ? ` ${l.alloy}` : ""} — ${l.city}, ${l.state}` : "Listing"} | Birch Aluminum Marketplace</title>
        {!l && <meta name="robots" content="noindex" />}
      </Helmet>
      <Navigation />
      <main className="container mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link to="/marketplace" className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground">← Marketplace</Link>
        {isLoading && <p role="status" className="py-16 text-center text-sm text-muted-foreground">Loading listing…</p>}
        {!l && error && (
          <section aria-labelledby="listing-load-error-heading" aria-busy={isFetching} className="mt-6 border border-border bg-background p-6 text-center sm:p-10">
            <h1 id="listing-load-error-heading" className="text-2xl font-bold">Listing could not be loaded</h1>
            <p role="status" className="mt-2 text-sm text-muted-foreground">{isFetching ? "Retrying listing…" : "Availability could not be checked. A connection error does not mean this listing has expired or closed."}</p>
            <button type="button" onClick={() => void refetch()} disabled={isFetching} className={`${btnOutline} mt-5 disabled:cursor-wait disabled:opacity-50`}>Try loading this listing again</button>
            <p className="mt-4 text-sm text-muted-foreground">While you wait, <Link to="/aluminum-coa-traceability" className="font-bold underline underline-offset-4">review alloy, volume and COA requirements</Link> for your next supply discussion.</p>
          </section>
        )}
        {!isLoading && !error && !l && (
          <section aria-labelledby="listing-unavailable-heading" className="mt-6 border border-border bg-background p-6 text-center sm:p-10">
            <h1 id="listing-unavailable-heading" className="text-2xl font-bold">Listing not available</h1>
            <p className="mt-2 text-sm text-muted-foreground">It may have expired, been closed, or is still awaiting approval.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link to="/marketplace" className={btnOutline}>Browse listings</Link>
              <Link to="/marketplace/account" className={btnOutline}>Prepare a buy request</Link>
            </div>
            <p className="mt-4 text-sm text-muted-foreground"><Link to="/aluminum-coa-traceability" className="font-bold underline underline-offset-4">Use the buyer qualification checklist</Link> to prepare future 356/380 ingot or sow requirements.</p>
            <p className="mt-3 text-xs text-muted-foreground">Businesses and listings require administrator approval before publication. A buy request does not confirm Birch production, inventory or a supply commitment.</p>
          </section>
        )}
        {l && (
          <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_340px]">
            <section className="border border-border bg-background p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-3">
                <TypeBadge type={l.type} />
                <Verified />
                {!isLive(l) && <span className="border border-foreground px-2 py-1 text-[10px] font-bold uppercase tracking-wider">{listingStatus(l)} — not public</span>}
              </div>
              <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{MATERIALS[l.material as keyof typeof MATERIALS]}{l.alloy ? ` · ${l.alloy}` : ""}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{l.city}, {l.state}</p>
              {photos.length > 0 && (
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  {photos.map((p) => <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer"><img src={p.url} alt={p.name} loading="lazy" className="aspect-[4/3] w-full object-cover" /></a>)}
                </div>
              )}
              <h2 className="mt-6 text-sm font-bold uppercase tracking-wider">Material specifications</h2>
              <p className="mt-2 whitespace-pre-line text-sm">{l.specs || "No additional specifications provided."}</p>
              {docs.length > 0 && (
                <>
                  <h2 className="mt-6 text-sm font-bold uppercase tracking-wider">Documents</h2>
                  <ul className="mt-2 space-y-1 text-sm">
                    {docs.map((d) => <li key={d.id}><a href={d.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 underline underline-offset-4"><FileText className="h-4 w-4" />{d.name}</a></li>)}
                  </ul>
                </>
              )}
            </section>
            <aside className="space-y-4">
              <section className="border border-border bg-background p-5">
                <p className="font-mono text-3xl font-bold">{fmtPricePerLb(l.price_per_lb)}</p>
                <dl className="mt-3">
                  <Row k="Listing type" v={TYPES[l.type as keyof typeof TYPES]} />
                  <Row k="Quantity" v={fmtQty(l.quantity_lb)} />
                  <Row k="Alloy grade" v={l.alloy || "—"} />
                  <Row k="Delivery terms" v={l.delivery_terms || "—"} />
                  <Row k="Availability" v={l.availability || "—"} />
                  <Row k="Listed" v={fmtDate(l.published_at)} />
                  <Row k="Valid until" v={fmtDate(l.expires_at)} />
                </dl>
                <a href={`mailto:${l.contact_email}?subject=${encodeURIComponent(`Birch Aluminum Marketplace: ${MATERIALS[l.material as keyof typeof MATERIALS]} ${l.alloy ?? ""}`.trim())}`} className={`${btnDark} mt-4 block text-center`}>Contact by email</a>
                <p className="mt-2 break-all text-center text-xs text-muted-foreground">{l.contact_email}</p>
              </section>
              <section className="border border-border bg-background p-5 text-xs text-muted-foreground">
                <p><b className="text-foreground">Disclaimer.</b> {DISCLAIMER}</p>
                {!reporting && <button onClick={() => setReporting(true)} className="mt-3 font-bold uppercase tracking-wider text-foreground underline underline-offset-4">Report this listing</button>}
                {reporting && (user ? (
                  <div className="mt-3 space-y-2">
                    <textarea aria-label="Reason for report" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={3} placeholder="What looks suspicious?" className={inputCls} />
                    <div className="flex gap-2">
                      <button onClick={report} disabled={busy} className={btnDark}>Send report</button>
                      <button onClick={() => setReporting(false)} className={btnOutline}>Cancel</button>
                    </div>
                  </div>
                ) : <p className="mt-3"><Link to={`/auth?next=/marketplace/listing/${l.id}`} className="font-bold text-foreground underline underline-offset-4">Sign in</Link> to report a listing.</p>)}
              </section>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default MarketplaceListing;
