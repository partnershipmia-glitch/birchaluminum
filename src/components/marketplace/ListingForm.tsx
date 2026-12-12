import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { X } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { BUCKET, MATERIALS, TYPES, US_STATES, blankToNull, firstError, isLive, listingSchema, type Company, type Listing } from "@/lib/marketplace";
import { Field, btnPrimary, btnOutline, inputCls } from "./ui";
import { checkFiles, uploadFiles } from "./files";
import { useListingFiles } from "./useMarketplace";

const ListingForm = ({ user, company, listing, onDone }: { user: User; company: Company; listing?: Listing; onDone: () => void }) => {
  const qc = useQueryClient();
  const [v, setV] = useState({
    type: listing?.type ?? "sell", material: listing?.material ?? "scrap", alloy: listing?.alloy ?? "", specs: listing?.specs ?? "",
    quantity_lb: listing ? String(listing.quantity_lb) : "", price_per_lb: listing?.price_per_lb != null ? String(listing.price_per_lb) : "",
    city: listing?.city ?? company.city, state: listing?.state ?? company.state, delivery_terms: listing?.delivery_terms ?? "",
    availability: listing?.availability ?? "", contact_email: listing?.contact_email ?? company.business_email,
  });
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const { data: existing = [] } = useListingFiles(listing?.id);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  const removeFile = async (id: string, path: string) => {
    const { error } = await supabase.from("marketplace_listing_files").delete().eq("id", id);
    if (error) return toast.error("The file could not be removed.");
    await supabase.storage.from(BUCKET).remove([path]);
    qc.invalidateQueries({ queryKey: ["mp"] });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = listingSchema.safeParse(v);
    if (!parsed.success) return toast.error(firstError(parsed.error));
    const fileErr = checkFiles(files);
    if (fileErr) return toast.error(fileErr);
    if (existing.length + files.length > 12) return toast.error("A listing can have up to 12 photos and documents.");
    setBusy(true);
    try {
      const row = blankToNull(parsed.data) as Record<string, unknown>;
      let id = listing?.id;
      if (listing) {
        const { error } = await supabase.from("marketplace_listings").update(row as never).eq("id", listing.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("marketplace_listings").insert({ ...row, user_id: user.id, company_id: company.id } as never).select("id").single();
        if (error) throw error;
        id = data.id;
      }
      if (files.length && id) {
        const up = await uploadFiles(user.id, `listings/${id}`, files);
        const { error } = await supabase.from("marketplace_listing_files").insert(up.map((u) => ({ ...u, listing_id: id!, user_id: user.id })));
        if (error) throw error;
      }
      toast.success("Listing sent to the administrator for approval.");
      qc.invalidateQueries({ queryKey: ["mp"] });
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : (err as { message?: string }).message ?? "The listing could not be saved.");
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 border border-foreground bg-background p-5 sm:grid-cols-2" noValidate>
      <h3 className="text-lg font-bold sm:col-span-2">{listing ? "Edit listing" : "New listing"}</h3>
      <Field label="Listing type" required>
        <select value={v.type} onChange={set("type")} className={inputCls}>{Object.entries(TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </Field>
      <Field label="Material" required>
        <select value={v.material} onChange={set("material")} className={inputCls}>{Object.entries(MATERIALS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </Field>
      <Field label="Alloy grade" hint="For example A356, A380, 6063."><input value={v.alloy} onChange={set("alloy")} maxLength={80} className={inputCls} /></Field>
      <Field label="Quantity, lb" required><input value={v.quantity_lb} onChange={set("quantity_lb")} inputMode="decimal" className={inputCls} /></Field>
      <Field label="Price per pound, $" hint="Leave empty for price on request."><input value={v.price_per_lb} onChange={set("price_per_lb")} inputMode="decimal" className={inputCls} /></Field>
      <Field label="Availability" hint="For example: available now, monthly, from March."><input value={v.availability} onChange={set("availability")} maxLength={200} className={inputCls} /></Field>
      <Field label="City" required><input value={v.city} onChange={set("city")} maxLength={100} className={inputCls} /></Field>
      <Field label="State" required>
        <select value={v.state} onChange={set("state")} className={inputCls}><option value="">—</option>{US_STATES.map((s) => <option key={s}>{s}</option>)}</select>
      </Field>
      <Field label="Delivery terms" hint="For example: FOB origin, delivered, pickup by truck."><input value={v.delivery_terms} onChange={set("delivery_terms")} maxLength={300} className={inputCls} /></Field>
      <Field label="Contact email" required hint="Shown publicly on the listing."><input type="email" value={v.contact_email} onChange={set("contact_email")} maxLength={255} className={inputCls} /></Field>
      <div className="sm:col-span-2"><Field label="Material specifications"><textarea value={v.specs} onChange={set("specs")} maxLength={2000} rows={4} className={inputCls} /></Field></div>
      <div className="sm:col-span-2">
        <Field label="Photos and supporting documents" hint="JPG, PNG, WebP or PDF, up to 10 MB each. Shown publicly once the listing is approved.">
          <input type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} className="text-sm" />
        </Field>
        {existing.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2 text-xs">
            {existing.map((f) => (
              <li key={f.id} className="flex items-center gap-1 border border-border px-2 py-1">
                <a href={f.url} target="_blank" rel="noopener noreferrer" className="max-w-[12rem] truncate underline underline-offset-2">{f.name}</a>
                <button type="button" aria-label={`Remove ${f.name}`} onClick={() => removeFile(f.id, f.path)}><X className="h-3.5 w-3.5" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {listing && isLive(listing) && <p className="text-xs text-muted-foreground sm:col-span-2">Changing a published listing, including its photos, takes it offline until the administrator approves it again.</p>}
      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" disabled={busy} className={btnPrimary}>{busy ? "Saving…" : "Send for approval"}</button>
        <button type="button" onClick={onDone} className={btnOutline}>Cancel</button>
      </div>
    </form>
  );
};

export default ListingForm;
