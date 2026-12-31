import { useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useSessionUser, signInWithGoogle } from "@/components/monitor/useSession";
import { useMyCompany, useMyListings } from "@/components/marketplace/useMarketplace";
import CompanyForm from "@/components/marketplace/CompanyForm";
import ListingForm from "@/components/marketplace/ListingForm";
import { TypeBadge, btnDark, btnOutline, btnPrimary } from "@/components/marketplace/ui";
import { COMPANY_STATUS, MATERIALS, fmtDate, fmtPricePerLb, fmtQty, isLive, listingStatus, type Listing } from "@/lib/marketplace";

const STATUS_TEXT: Record<string, string> = {
  pending: "Your application is under review. You will be able to post listings once an administrator approves it.",
  info_requested: "The administrator needs more information. Update your details or add documents below and send again.",
  approved: "Your business is verified. You can post buy requests and sell offers.",
  rejected: "Your application was not approved. You can correct your details and send it again.",
  suspended: "Your business account is suspended and its listings are offline.",
};

const MarketplaceAccount = () => {
  const { user, isAdmin } = useSessionUser();
  const qc = useQueryClient();
  const { data: company, isLoading } = useMyCompany(user?.id);
  const { data: listings = [] } = useMyListings(user?.id);
  const [editCompany, setEditCompany] = useState(false);
  const [form, setForm] = useState<{ listing?: Listing } | null>(null);

  const mine = listings.filter((l) => ["pending", "published"].includes(l.status));
  const matchKey = mine.map((l) => `${l.type}:${l.material}`).sort().join(",");
  const { data: matches = [] } = useQuery({
    queryKey: ["mp", "matches", user?.id, matchKey],
    enabled: !!user && mine.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from("marketplace_listings").select("*").eq("status", "published").gt("expires_at", new Date().toISOString())
        .neq("user_id", user!.id).in("material", [...new Set(mine.map((l) => l.material))]).order("published_at", { ascending: false }).limit(100);
      return ((data ?? []) as Listing[]).filter((o) => mine.some((m) => m.material === o.material && m.type !== o.type)).slice(0, 12);
    },
  });

  const act = async (l: Listing, patch: Record<string, unknown>, done: string) => {
    const { error } = await supabase.from("marketplace_listings").update(patch as never).eq("id", l.id);
    if (error) return toast.error(error.message || "The listing could not be updated.");
    toast.success(done);
    qc.invalidateQueries({ queryKey: ["mp"] });
  };
  const renew = (l: Listing) => isLive(l)
    ? act(l, { expires_at: new Date(Date.now() + 366 * 864e5).toISOString() }, "Listing renewed.")
    : act(l, { status: "pending" }, "Listing sent to the administrator for approval.");

  return (
    <div className="min-h-screen bg-secondary">
      <Helmet><title>My business & listings | Birch Aluminum Marketplace</title></Helmet>
      <Navigation />
      <main className="container mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link to="/marketplace" className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground">← Marketplace</Link>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">My business & listings</h1>
          </div>
          <div className="flex items-center gap-3 text-xs">
            {isAdmin && <Link to="/marketplace/admin" className={btnDark}>Admin dashboard</Link>}
            {user && <button onClick={() => supabase.auth.signOut()} className="font-bold uppercase tracking-wider underline underline-offset-4">Sign out</button>}
          </div>
        </div>

        {!user && (
          <section className="border border-border bg-background p-6">
            <h2 className="text-xl font-bold">Sign in to register your business</h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">The marketplace is open to businesses registered, operating, or maintaining a verified production facility in the United States. Your email address is confirmed when you sign in.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button onClick={() => signInWithGoogle("/marketplace/account")} className={btnPrimary}>Sign in with Google</button>
              <Link to="/auth?next=/marketplace/account" className={btnOutline}>Sign in with email</Link>
            </div>
            <div className="mt-6 space-y-3 border-t border-border pt-5" aria-labelledby="buyer-preparation-heading">
              <h3 id="buyer-preparation-heading" className="font-bold">Preparing a 356/380 ingot or sow buy request?</h3>
              <p className="text-sm text-muted-foreground">You can review the requirements before creating an account. For a useful, non-confidential request, prepare:</p>
              <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                <li>Target alloy family and ingot or sow format; note whether custom chemistry needs a separate technical review.</li>
                <li>Monthly consumption and quantity per delivery, each with units, plus delivery region and requested timing.</li>
                <li>COA, heat identification and receiving requirements; keep proprietary specifications out of public listings and photos.</li>
              </ul>
              <Link to="/aluminum-coa-traceability" className="inline-block text-sm font-bold underline underline-offset-4">Read the buyer COA and receiving checklist</Link>
              <p className="text-xs text-muted-foreground">Business approval comes before listing submission; each listing also needs administrator approval before publication. Birch is in development. A buy request does not confirm Birch production, availability, pricing or delivery.</p>
            </div>
          </section>
        )}

        {user && isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}

        {user && !isLoading && (
          <section className="border border-border bg-background p-5 sm:p-6">
            {!company ? (
              <>
                <h2 className="text-xl font-bold">Business application</h2>
                <p className="mb-5 mt-1 text-sm text-muted-foreground">Every application is checked automatically and then reviewed by an administrator.</p>
                <CompanyForm user={user} company={null} />
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Business</p>
                    <h2 className="text-xl font-bold">{company.legal_name}</h2>
                    <p className="text-sm text-muted-foreground">{company.city}, {company.state}</p>
                  </div>
                  <span className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider ${company.status === "approved" ? "bg-brand text-primary" : "border border-foreground"}`}>{COMPANY_STATUS[company.status]}</span>
                </div>
                <p className="mt-3 text-sm">{STATUS_TEXT[company.status]}</p>
                {company.admin_note && <p className="mt-3 border-l-4 border-foreground bg-secondary p-3 text-sm"><b>Message from the administrator:</b> {company.admin_note}</p>}
                {editCompany || ["info_requested", "rejected"].includes(company.status)
                  ? <div className="mt-5 border-t border-border pt-5"><CompanyForm key={company.updated_at} user={user} company={company} onDone={editCompany ? () => setEditCompany(false) : undefined} /></div>
                  : company.status !== "suspended" && <button onClick={() => setEditCompany(true)} className="mt-4 text-xs font-bold uppercase tracking-wider underline underline-offset-4">Edit business details</button>}
              </>
            )}
          </section>
        )}

        {user && company && (company.status === "approved" || listings.length > 0) && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">My listings</h2>
              {company.status === "approved" && !form && <button onClick={() => setForm({})} className={btnPrimary}>New listing</button>}
            </div>
            {form && <ListingForm key={form.listing?.id ?? "new"} user={user} company={company} listing={form.listing} onDone={() => setForm(null)} />}
            {listings.length === 0 && !form && <p className="border border-border bg-background p-6 text-sm text-muted-foreground">You have no listings yet. Post your first buy request or sell offer.</p>}
            <ul className="space-y-3">
              {listings.map((l) => (
                <li key={l.id} className="border border-border bg-background p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2"><TypeBadge type={l.type} /><span className="text-[11px] font-bold uppercase tracking-wider">{listingStatus(l)}</span></div>
                      <p className="mt-2 font-bold">{MATERIALS[l.material as keyof typeof MATERIALS]}{l.alloy ? ` · ${l.alloy}` : ""}</p>
                      <p className="font-mono text-xs">{fmtQty(l.quantity_lb)} · {fmtPricePerLb(l.price_per_lb)} · {l.city}, {l.state}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Created {fmtDate(l.created_at)}{l.status === "published" ? ` · ${isLive(l) ? "expires" : "expired"} ${fmtDate(l.expires_at)}` : ""}</p>
                      {l.admin_note && <p className="mt-2 text-xs"><b>Administrator:</b> {l.admin_note}</p>}
                    </div>
                    {l.status !== "suspended" && company.status === "approved" && (
                      <div className="flex flex-wrap gap-2">
                        {isLive(l) && <Link to={`/marketplace/listing/${l.id}`} className={btnOutline}>View</Link>}
                        <button onClick={() => setForm({ listing: l })} className={btnOutline}>Edit</button>
                        {(l.status === "published" || l.status === "closed") && <button onClick={() => renew(l)} className={btnOutline}>{isLive(l) ? "Renew" : "Relist"}</button>}
                        {["pending", "published"].includes(l.status) && <button onClick={() => act(l, { status: "closed" }, "Listing closed.")} className={btnDark}>Close</button>}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {matches.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xl font-bold">Matching opportunities</h2>
            <p className="text-sm text-muted-foreground">Published listings on the other side of the market for the materials you posted.</p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {matches.map((m) => (
                <li key={m.id}>
                  <Link to={`/marketplace/listing/${m.id}`} className="block border border-border bg-background p-4 hover:border-foreground">
                    <TypeBadge type={m.type} />
                    <p className="mt-2 font-bold">{MATERIALS[m.material as keyof typeof MATERIALS]}{m.alloy ? ` · ${m.alloy}` : ""}</p>
                    <p className="font-mono text-xs">{fmtQty(m.quantity_lb)} · {fmtPricePerLb(m.price_per_lb)} · {m.city}, {m.state}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default MarketplaceAccount;
