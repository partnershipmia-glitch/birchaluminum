import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck } from "lucide-react";
import { MATERIALS, TYPES, fmtDate, fmtPricePerLb, fmtQty, type Listing } from "@/lib/marketplace";

export const inputCls = "w-full border border-border bg-background px-3 py-2 text-sm focus:border-foreground focus:outline-none";
export const btnPrimary = "bg-brand px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-primary hover:opacity-90 disabled:opacity-50";
export const btnDark = "bg-foreground px-4 py-2 text-xs font-bold uppercase tracking-wider text-background hover:opacity-90 disabled:opacity-50";
export const btnOutline = "border border-foreground px-4 py-2 text-xs font-bold uppercase tracking-wider hover:bg-foreground hover:text-background disabled:opacity-50";

export const Field = ({ label, required, children, hint }: { label: string; required?: boolean; children: ReactNode; hint?: string }) => {
  const hintId = `${useId()}-hint`;
  // Only decorate a direct native control; grouped/custom children retain their own semantics.
  const control = isValidElement(children) && ["input", "select", "textarea"].includes(String(children.type))
    ? children as ReactElement<{ "aria-describedby"?: string; "aria-required"?: boolean | "true" | "false"; required?: boolean }>
    : null;
  const describedBy = [control?.props["aria-describedby"], hint ? hintId : undefined].filter(Boolean).join(" ");

  return (
    <div>
      <label className="block">
        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider">{label}{required && <span aria-hidden="true"> *</span>}</span>
        {control ? cloneElement(control, {
          "aria-describedby": describedBy || undefined,
          "aria-required": control.props["aria-required"] ?? (required || control.props.required ? true : undefined),
        }) : children}
      </label>
      {hint && <p id={hintId} className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
};

export const TypeBadge = ({ type }: { type: string }) => (
  <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${type === "sell" ? "bg-brand text-primary" : "bg-foreground text-background"}`}>
    {type === "sell" ? "Sell" : "Buy"}
  </span>
);

export const Verified = () => (
  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider"><BadgeCheck className="h-4 w-4" /> Verified U.S. business</span>
);

export const ListingCard = ({ l, thumb }: { l: Listing; thumb?: string }) => (
  <Link to={`/marketplace/listing/${l.id}`} className="group flex flex-col border border-border bg-background transition-colors hover:border-foreground">
    <div className="relative aspect-[16/9] overflow-hidden bg-secondary">
      {thumb ? <img src={thumb} alt={`${MATERIALS[l.material as keyof typeof MATERIALS]} ${l.alloy ?? ""}`} loading="lazy" className="h-full w-full object-cover" />
        : <div className="flex h-full items-center justify-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground">No photo</div>}
      <span className="absolute left-3 top-3"><TypeBadge type={l.type} /></span>
    </div>
    <div className="flex flex-1 flex-col gap-2 p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{TYPES[l.type as keyof typeof TYPES]}</p>
      <h3 className="text-lg font-bold leading-tight">{MATERIALS[l.material as keyof typeof MATERIALS]}{l.alloy ? ` · ${l.alloy}` : ""}</h3>
      <div className="flex items-baseline justify-between gap-3 font-mono text-sm">
        <span className="font-bold">{fmtPricePerLb(l.price_per_lb)}</span>
        <span>{fmtQty(l.quantity_lb)}</span>
      </div>
      <p className="text-sm text-muted-foreground">{l.city}, {l.state}{l.availability ? ` · ${l.availability}` : ""}</p>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
        <Verified />
        <span className="text-[11px] text-muted-foreground">Listed {fmtDate(l.published_at)}</span>
      </div>
    </div>
  </Link>
);
