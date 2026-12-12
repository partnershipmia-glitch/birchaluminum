import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { US_BASIS, US_STATES, blankToNull, companySchema, firstError, type Company } from "@/lib/marketplace";
import { Field, btnPrimary, btnOutline, inputCls } from "./ui";
import { checkFiles, uploadFiles } from "./files";
import { signedUrls } from "./useMarketplace";

const CompanyForm = ({ user, company, onDone }: { user: User; company: Company | null; onDone?: () => void }) => {
  const qc = useQueryClient();
  const [v, setV] = useState({
    legal_name: company?.legal_name ?? "", address: company?.address ?? "", city: company?.city ?? "", state: company?.state ?? "",
    zip: company?.zip ?? "", website: company?.website ?? "", business_email: company?.business_email ?? user.email ?? "",
    contact_name: company?.contact_name ?? "", phone: company?.phone ?? "", us_basis: company?.us_basis ?? "registered",
  });
  const [docs, setDocs] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  const { data: existing = [] } = useQuery({
    queryKey: ["mp", "company-files", company?.id],
    enabled: !!company,
    queryFn: async () => {
      const { data } = await supabase.from("marketplace_company_files").select("*").eq("company_id", company!.id).order("created_at");
      const urls = await signedUrls((data ?? []).map((d) => d.path));
      return (data ?? []).map((d) => ({ ...d, url: urls.get(d.path) ?? "" }));
    },
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = companySchema.safeParse(v);
    if (!parsed.success) return toast.error(firstError(parsed.error));
    const fileErr = checkFiles(docs);
    if (fileErr) return toast.error(fileErr);
    setBusy(true);
    try {
      const row = blankToNull(parsed.data) as Record<string, string | null>;
      let id = company?.id;
      if (company) {
        const { error } = await supabase.from("marketplace_companies").update({ ...row, ...(["info_requested", "rejected"].includes(company.status) ? { status: "pending" } : {}) } as never).eq("id", company.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("marketplace_companies").insert({ ...row, user_id: user.id } as never).select("id").single();
        if (error) throw error;
        id = data.id;
      }
      if (docs.length && id) {
        const up = await uploadFiles(user.id, "company", docs);
        const { error } = await supabase.from("marketplace_company_files").insert(up.map((u) => ({ company_id: id!, user_id: user.id, path: u.path, name: u.name })));
        if (error) throw error;
      }
      // Automatic checks; awaited so leaving the page cannot drop them. The result is visible to the administrator only.
      await supabase.functions.invoke("verify-company", { body: {} }).catch(() => undefined);
      toast.success(company ? "Business details sent for review." : "Application submitted for review.");
      setDocs([]);
      qc.invalidateQueries({ queryKey: ["mp"] });
      onDone?.();
    } catch (err) {
      const code = (err as { code?: string }).code;
      toast.error(code === "23505" ? "This account already has a business application." : err instanceof Error && !code ? err.message : "The application could not be saved. Please check the form.");
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2"><Field label="Legal company name" required><input value={v.legal_name} onChange={set("legal_name")} maxLength={200} className={inputCls} /></Field></div>
      <div className="sm:col-span-2"><Field label="Business address" required hint="Kept private — only city and state appear on your listings."><input value={v.address} onChange={set("address")} maxLength={300} autoComplete="street-address" className={inputCls} /></Field></div>
      <Field label="City" required><input value={v.city} onChange={set("city")} maxLength={100} className={inputCls} /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="State" required>
          <select value={v.state} onChange={set("state")} className={inputCls}><option value="">—</option>{US_STATES.map((s) => <option key={s}>{s}</option>)}</select>
        </Field>
        <Field label="ZIP code" required><input value={v.zip} onChange={set("zip")} inputMode="numeric" maxLength={10} className={inputCls} /></Field>
      </div>
      <Field label="Company website" hint="If available."><input value={v.website} onChange={set("website")} maxLength={300} placeholder="https://" className={inputCls} /></Field>
      <Field label="Business email" required><input type="email" value={v.business_email} onChange={set("business_email")} maxLength={255} className={inputCls} /></Field>
      <Field label="Contact person" required><input value={v.contact_name} onChange={set("contact_name")} maxLength={120} autoComplete="name" className={inputCls} /></Field>
      <Field label="Phone number" required hint="Kept private."><input type="tel" value={v.phone} onChange={set("phone")} maxLength={30} autoComplete="tel" className={inputCls} /></Field>
      <div className="sm:col-span-2">
        <Field label="U.S. eligibility" required>
          <select value={v.us_basis} onChange={set("us_basis")} className={inputCls}>{Object.entries(US_BASIS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Supporting documents" hint="Optional: registration certificate, business license. JPG, PNG, WebP or PDF, up to 10 MB each. Visible to administrators only.">
          <input type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setDocs(Array.from(e.target.files ?? []))} className="text-sm" />
        </Field>
        {existing.length > 0 && (
          <ul className="mt-2 space-y-1 text-sm">
            {existing.map((d) => <li key={d.id}><a href={d.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{d.name}</a></li>)}
          </ul>
        )}
      </div>
      {company?.status === "approved" && <p className="text-xs text-muted-foreground sm:col-span-2">Changing these details sends your business back for administrator review.</p>}
      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" disabled={busy} className={btnPrimary}>{busy ? "Saving…" : company ? "Save and send for review" : "Submit application"}</button>
        {onDone && <button type="button" onClick={onDone} className={btnOutline}>Cancel</button>}
      </div>
    </form>
  );
};

export default CompanyForm;
