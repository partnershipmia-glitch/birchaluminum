import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Navigation from "@/components/Navigation";
import { supabase } from "@/integrations/supabase/client";
import { useSessionUser, signInWithGoogle } from "@/components/monitor/useSession";
import { signedUrls } from "@/components/marketplace/useMarketplace";
import { TypeBadge, btnDark, btnOutline, btnPrimary, inputCls } from "@/components/marketplace/ui";
import { COMPANY_STATUS, MATERIALS, US_BASIS, fmtDate, fmtPricePerLb, fmtQty, listingStatus, type Company, type Listing } from "@/lib/marketplace";

const TABS = [["companies", "Businesses"], ["listings", "Listings"], ["reports", "Reports"], ["history", "History"], ["settings", "Settings"]] as const;
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const ORDER: Record<string, number> = { pending: 0, info_requested: 1, approved: 2, suspended: 3, rejected: 4, published: 2, closed: 5 };

const useAdminData = (enabled: boolean) =>
  useQuery({
    queryKey: ["mp", "admin"],
    enabled,
    queryFn: async () => {
      const [c, l, v, f, r, e, s] = await Promise.all([
        supabase.from("marketplace_companies").select("*").order("created_at", { ascending: false }).limit(1000),
        supabase.from("marketplace_listings").select("*").order("created_at", { ascending: false }).limit(1000),
        supabase.from("marketplace_verifications").select("*").order("created_at", { ascending: false }).limit(1000),
        supabase.from("marketplace_company_files").select("*").order("created_at").limit(1000),
        supabase.from("marketplace_reports").select("*").order("created_at", { ascending: false }).limit(500),
        supabase.from("marketplace_events").select("*").order("created_at", { ascending: false }).limit(300),
        supabase.from("marketplace_settings").select("*").maybeSingle(),
      ]);
      const err = c.error ?? l.error ?? v.error ?? f.error ?? r.error ?? e.error ?? s.error;
      if (err) throw err;
      const urls = await signedUrls((f.data ?? []).map((x) => x.path));
      return {
        companies: (c.data ?? []) as Company[], listings: (l.data ?? []) as Listing[], verifications: v.data ?? [],
        files: (f.data ?? []).map((x) => ({ ...x, url: urls.get(x.path) ?? "" })), reports: r.data ?? [], events: e.data ?? [], settings: s.data,
      };
    },
  });

const NoteActions = ({ actions, onAct }: { actions: { label: string; status: string; needsNote?: boolean; primary?: boolean }[]; onAct: (status: string, note: string | null) => Promise<void> }) => {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (a: { status: string; needsNote?: boolean }) => {
    if (a.needsNote && note.trim().length < 3) return toast.error("Write a short message for the business first.");
    setBusy(true); await onAct(a.status, note.trim() ? note.trim().slice(0, 1000) : null); setBusy(false); setNote("");
  };
  return (
    <div className="mt-3 space-y-2">
      <textarea aria-label="Message to the business" value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000} placeholder="Message to the business (required to reject, suspend or request information)" className={inputCls} />
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => <button key={a.label} disabled={busy} onClick={() => run(a)} className={a.primary ? btnPrimary : btnOutline}>{a.label}</button>)}
      </div>
    </div>
  );
};

const MarketplaceAdmin = () => {
  const { user, isAdmin } = useSessionUser();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([k]) => k === params.get("tab")) ? params.get("tab")! : "companies";
  const { data, isLoading, error } = useAdminData(isAdmin);
  const [days, setDays] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["mp"] });

  const setCompany = async (c: Company, patch: Record<string, unknown>, msg: string) => {
    const { error } = await supabase.from("marketplace_companies").update(patch as never).eq("id", c.id);
    if (error) return void toast.error(error.message);
    toast.success(msg); refresh();
  };
  const setListing = async (l: Listing, status: string, note: string | null) => {
    const { error } = await supabase.from("marketplace_listings").update({ status, admin_note: note }).eq("id", l.id);
    if (error) return void toast.error(error.message);
    toast.success(status === "published" ? "Listing published." : "Listing updated."); refresh();
  };

  const companyName = (id: string | null) => data?.companies.find((c) => c.id === id)?.legal_name ?? "—";
  const pendingC = data?.companies.filter((c) => c.status === "pending").length ?? 0;
  const pendingL = data?.listings.filter((l) => l.status === "pending").length ?? 0;
  const openR = data?.reports.filter((r) => r.status === "open").length ?? 0;
  const counts: Record<string, number> = { companies: pendingC, listings: pendingL, reports: openR };

  return (
    <div className="min-h-screen bg-secondary">
      <Navigation />
      <main className="container mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link to="/marketplace" className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground">← Marketplace</Link>
        <h1 className="mb-6 mt-2 text-3xl font-bold tracking-tight">Marketplace admin</h1>
        {!user && <div className="flex flex-wrap gap-3"><button onClick={() => signInWithGoogle("/marketplace/admin")} className={btnPrimary}>Sign in with Google</button><Link to="/auth?next=/marketplace/admin" className={btnOutline}>Sign in with email</Link></div>}
        {user && !isAdmin && <p className="text-muted-foreground">Your account does not have administrator access.</p>}
        {isAdmin && (
          <>
            <div className="mb-5 flex flex-wrap gap-1" role="tablist">
              {TABS.map(([k, label]) => (
                <button key={k} role="tab" aria-selected={tab === k} onClick={() => setParams({ tab: k }, { replace: true })}
                  className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${tab === k ? "bg-foreground text-background" : "border border-border bg-background text-muted-foreground hover:text-foreground"}`}>
                  {label}{counts[k] ? ` (${counts[k]})` : ""}
                </button>
              ))}
            </div>
            {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
            {error && <p className="text-sm font-bold">The dashboard could not be loaded.</p>}

            {data && tab === "companies" && (
              <ul className="space-y-4">
                {data.companies.length === 0 && <li className="border border-border bg-background p-6 text-sm text-muted-foreground">No business applications yet.</li>}
                {[...data.companies].sort((a, b) => ORDER[a.status] - ORDER[b.status]).map((c) => {
                  const ver = data.verifications.find((v) => v.company_id === c.id);
                  const docs = data.files.filter((f) => f.company_id === c.id);
                  const checks = (ver?.checks ?? {}) as Record<string, unknown>;
                  return (
                    <li key={c.id} className="border border-border bg-background p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 className="text-lg font-bold">{c.legal_name}</h2>
                          <p className="text-sm">{c.address}, {c.city}, {c.state} {c.zip}</p>
                          <p className="text-sm text-muted-foreground">{US_BASIS[c.us_basis as keyof typeof US_BASIS]} · applied {fmtDate(c.created_at)}</p>
                        </div>
                        <span className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider ${c.status === "approved" ? "bg-brand text-primary" : "border border-foreground"}`}>{COMPANY_STATUS[c.status]}</span>
                      </div>
                      <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                        <div><dt className="inline text-muted-foreground">Contact: </dt><dd className="inline font-bold">{c.contact_name}</dd></div>
                        <div><dt className="inline text-muted-foreground">Phone: </dt><dd className="inline font-bold">{c.phone}</dd></div>
                        <div><dt className="inline text-muted-foreground">Email: </dt><dd className="inline break-all font-bold">{c.business_email}</dd></div>
                        <div><dt className="inline text-muted-foreground">Website: </dt><dd className="inline break-all font-bold">{c.website ? <a href={/^https?:\/\//i.test(c.website) ? c.website : `https://${c.website}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{c.website}</a> : "—"}</dd></div>
                      </dl>
                      <div className="mt-4 border-t border-border pt-3">
                        <p className="text-[11px] font-bold uppercase tracking-wider">Automatic checks{ver ? ` · ${when(ver.created_at)}` : ""}</p>
                        {!ver && <p className="mt-1 text-sm text-muted-foreground">Not run yet.</p>}
                        {ver && (
                          <>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Email confirmed: {checks.email_confirmed ? "yes" : "no"} · Website reachable: {checks.website_reachable == null ? "n/a" : checks.website_reachable ? "yes" : "no"} · Email matches website: {checks.email_matches_website ? "yes" : "no"} · ZIP state: {String(checks.zip_state ?? "n/a")}
                            </p>
                            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm font-bold">{ver.flags.map((f) => <li key={f}>{f}</li>)}</ul>
                          </>
                        )}
                        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                          <a href={`https://www.google.com/search?q=${encodeURIComponent(`${c.state} secretary of state business entity search ${c.legal_name}`)}`} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">Find the state registry</a>
                          <label className="flex items-center gap-2"><input type="checkbox" checked={c.registry_confirmed} onChange={(e) => setCompany(c, { registry_confirmed: e.target.checked }, "Saved.")} /> Registration confirmed by me</label>
                        </div>
                        {docs.length > 0 && <p className="mt-3 text-sm">Documents: {docs.map((d, i) => <span key={d.id}>{i > 0 && ", "}<a href={d.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{d.name}</a></span>)}</p>}
                        {c.admin_note && <p className="mt-3 text-sm"><b>Last message:</b> {c.admin_note}</p>}
                      </div>
                      <NoteActions
                        actions={[
                          ...(c.status !== "approved" ? [{ label: "Approve", status: "approved", primary: true }] : []),
                          { label: "Request information", status: "info_requested", needsNote: true },
                          ...(c.status !== "rejected" ? [{ label: "Reject", status: "rejected", needsNote: true }] : []),
                          ...(c.status !== "suspended" ? [{ label: "Suspend", status: "suspended", needsNote: true }] : []),
                        ]}
                        onAct={(status, note) => setCompany(c, { status, admin_note: note }, `Business: ${COMPANY_STATUS[status].toLowerCase()}.`)}
                      />
                    </li>
                  );
                })}
              </ul>
            )}

            {data && tab === "listings" && (
              <ul className="space-y-4">
                {data.listings.length === 0 && <li className="border border-border bg-background p-6 text-sm text-muted-foreground">No listings yet.</li>}
                {[...data.listings].sort((a, b) => ORDER[a.status] - ORDER[b.status]).map((l) => {
                  const co = data.companies.find((c) => c.id === l.company_id);
                  return (
                    <li key={l.id} className="border border-border bg-background p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2"><TypeBadge type={l.type} /><span className="text-[11px] font-bold uppercase tracking-wider">{listingStatus(l)}</span></div>
                          <h2 className="mt-2 text-lg font-bold">{MATERIALS[l.material as keyof typeof MATERIALS]}{l.alloy ? ` · ${l.alloy}` : ""}</h2>
                          <p className="font-mono text-xs">{fmtQty(l.quantity_lb)} · {fmtPricePerLb(l.price_per_lb)} · {l.city}, {l.state}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{co?.legal_name ?? "—"} ({co ? COMPANY_STATUS[co.status] : "unknown"}) · {l.contact_email} · submitted {fmtDate(l.created_at)}{l.expires_at ? ` · expires ${fmtDate(l.expires_at)}` : ""}</p>
                          {l.specs && <p className="mt-2 whitespace-pre-line text-sm">{l.specs}</p>}
                          {(l.delivery_terms || l.availability) && <p className="mt-1 text-sm text-muted-foreground">{[l.delivery_terms, l.availability].filter(Boolean).join(" · ")}</p>}
                          {l.admin_note && <p className="mt-2 text-sm"><b>Last message:</b> {l.admin_note}</p>}
                        </div>
                        <Link to={`/marketplace/listing/${l.id}`} className={btnOutline}>Open with photos</Link>
                      </div>
                      <NoteActions
                        actions={[
                          ...(l.status !== "published" && co?.status === "approved" ? [{ label: "Approve and publish", status: "published", primary: true }] : []),
                          ...(l.status !== "rejected" ? [{ label: "Reject", status: "rejected", needsNote: true }] : []),
                          ...(l.status !== "suspended" ? [{ label: "Suspend", status: "suspended", needsNote: true }] : []),
                        ]}
                        onAct={(status, note) => setListing(l, status, note)}
                      />
                      {l.status !== "published" && co?.status !== "approved" && <p className="mt-2 text-xs text-muted-foreground">This listing can be published once its business is approved.</p>}
                    </li>
                  );
                })}
              </ul>
            )}

            {data && tab === "reports" && (
              <ul className="space-y-3">
                {data.reports.length === 0 && <li className="border border-border bg-background p-6 text-sm text-muted-foreground">No reports.</li>}
                {data.reports.map((r) => {
                  const l = data.listings.find((x) => x.id === r.listing_id);
                  return (
                    <li key={r.id} className="border border-border bg-background p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider">{r.status === "open" ? "Open" : "Resolved"} · {when(r.created_at)}</p>
                      <p className="mt-1 text-sm">{r.reason}</p>
                      <p className="mt-1 text-sm text-muted-foreground">Listing: {l ? <Link to={`/marketplace/listing/${l.id}`} className="underline underline-offset-2">{MATERIALS[l.material as keyof typeof MATERIALS]} {l.alloy ?? ""} — {companyName(l.company_id)}</Link> : "removed"}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {r.status === "open" && <button className={btnDark} onClick={async () => { const { error } = await supabase.from("marketplace_reports").update({ status: "resolved" }).eq("id", r.id); if (error) return void toast.error(error.message); refresh(); }}>Mark resolved</button>}
                        {l && l.status !== "suspended" && <button className={btnOutline} onClick={() => setListing(l, "suspended", "Suspended after a report.")}>Suspend listing</button>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {data && tab === "history" && (
              <div className="overflow-x-auto border border-border bg-background">
                <table className="w-full min-w-[560px] text-sm">
                  <thead><tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground"><th className="p-3">When</th><th>Item</th><th>Business</th><th>Event</th><th className="pr-3">Note</th></tr></thead>
                  <tbody>
                    {data.events.length === 0 && <tr><td colSpan={5} className="p-6 text-muted-foreground">No history yet.</td></tr>}
                    {data.events.map((e) => {
                      const d = (e.detail ?? {}) as Record<string, unknown>;
                      return (
                        <tr key={e.id} className="border-b border-border/60 align-top">
                          <td className="whitespace-nowrap p-3 font-mono text-xs">{when(e.created_at)}</td>
                          <td className="capitalize">{e.entity}</td>
                          <td>{companyName(e.company_id)}</td>
                          <td className="font-bold">{e.action.replace("status:", "→ ").replace("_", " ")}{d.from ? <span className="font-normal text-muted-foreground"> (was {String(d.from).replace("_", " ")})</span> : null}</td>
                          <td className="pr-3 text-muted-foreground">{d.note ? String(d.note) : ""}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {data && tab === "settings" && (
              <section className="max-w-md border border-border bg-background p-5">
                <h2 className="text-lg font-bold">Listing lifetime</h2>
                <p className="mt-1 text-sm text-muted-foreground">A published listing expires automatically after this many days. Currently <b className="text-foreground">{data.settings?.listing_days ?? 30} days</b>. Applies to listings published or renewed from now on.</p>
                <div className="mt-3 flex gap-2">
                  <input aria-label="Days" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} placeholder="Days (1–365)" className={inputCls} />
                  <button className={btnDark} onClick={async () => {
                    const n = Number(days);
                    if (!Number.isInteger(n) || n < 1 || n > 365) return void toast.error("Enter a whole number of days from 1 to 365.");
                    const { error } = await supabase.from("marketplace_settings").update({ listing_days: n, updated_at: new Date().toISOString() }).eq("id", true);
                    if (error) return void toast.error(error.message);
                    toast.success("Saved."); setDays(""); refresh();
                  }}>Save</button>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default MarketplaceAdmin;
