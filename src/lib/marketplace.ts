import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";

export type Company = Tables<"marketplace_companies">;
export type Listing = Tables<"marketplace_listings">;
export type ListingFile = Tables<"marketplace_listing_files">;

export const US_STATES = ["AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"] as const;

export const MATERIALS = { scrap: "Aluminum scrap", ingot: "Aluminum ingots", sow: "Aluminum sows" } as const;
export const TYPES = { buy: "Buy request", sell: "Sell offer" } as const;
export const US_BASIS = { registered: "Registered in the United States", operating: "Operating in the United States", facility: "Production facility in the United States" } as const;
export const COMPANY_STATUS: Record<string, string> = { pending: "Under review", info_requested: "More information requested", approved: "Verified", rejected: "Not approved", suspended: "Suspended" };

export const DISCLAIMER =
  "Birch Aluminum facilitates business connections only. It is not a party to any transaction and does not guarantee transactions, material quality, or payments. Verify every counterparty and material independently.";

const opt = (max: number) => z.string().trim().max(max, `Maximum ${max} characters`).optional().or(z.literal(""));
const state = z.string().refine((s) => (US_STATES as readonly string[]).includes(s), "Choose a U.S. state");

export const companySchema = z.object({
  legal_name: z.string().trim().min(2, "Enter the legal company name").max(200),
  address: z.string().trim().min(3, "Enter the business address").max(300),
  city: z.string().trim().min(2, "Enter the city").max(100),
  state,
  zip: z.string().trim().regex(/^\d{5}(-\d{4})?$/, "Enter a U.S. ZIP code"),
  website: opt(300),
  business_email: z.string().trim().email("Enter a valid business email").max(255),
  contact_name: z.string().trim().min(2, "Enter the contact person's name").max(120),
  phone: z.string().trim().min(7, "Enter a phone number").max(30).regex(/^[0-9+()\-.\s]+$/, "Phone can contain digits, spaces and + ( ) - ."),
  us_basis: z.enum(["registered", "operating", "facility"]),
});

export const listingSchema = z.object({
  type: z.enum(["buy", "sell"]),
  material: z.enum(["scrap", "ingot", "sow"]),
  alloy: opt(80),
  specs: opt(2000),
  quantity_lb: z.coerce.number({ invalid_type_error: "Enter the quantity in pounds" }).positive("Quantity must be above zero").max(1e10),
  price_per_lb: z.union([z.literal(""), z.coerce.number().min(0, "Price cannot be negative").max(1000, "Price per pound looks too high")]),
  city: z.string().trim().min(2, "Enter the city").max(100),
  state,
  delivery_terms: opt(300),
  availability: opt(200),
  contact_email: z.string().trim().email("Enter a valid contact email").max(255),
});

export const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "Please check the form.";
export const blankToNull = <T extends Record<string, unknown>>(o: T) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === "" || v === undefined ? null : v])) as T;

export const isLive = (l: Pick<Listing, "status" | "expires_at">) => l.status === "published" && !!l.expires_at && new Date(l.expires_at).getTime() > Date.now();
/** Status as the owner sees it; a published listing past its date reads as expired. */
export const listingStatus = (l: Pick<Listing, "status" | "expires_at">) => {
  if (l.status === "published") return isLive(l) ? "Published" : "Expired";
  return { pending: "Awaiting approval", rejected: "Not approved", closed: "Closed", suspended: "Suspended" }[l.status] ?? l.status;
};

export const fmtQty = (n: number) => `${Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 })} lb`;
export const fmtPricePerLb = (n: number | null) => (n == null ? "Price on request" : `$${Number(n).toFixed(Number(n) < 10 ? 3 : 2)}/lb`);
export const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—");

export const BUCKET = "marketplace";
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const safeFileName = (n: string) => n.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-120);
/** Text safe to place inside a PostgREST or() filter. */
export const safeSearch = (s: string) => s.replace(/[,()%*\\"']/g, " ").trim().slice(0, 60);
