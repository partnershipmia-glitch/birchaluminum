// Turns EPA facility-registry records into map facilities. Pure functions, no I/O.

export type EpaRecord = {
  FacName?: string | null; FacStreet?: string | null; FacCity?: string | null; FacState?: string | null; FacZip?: string | null;
  RegistryID?: string | null; FacSICCodes?: string | null; FacNAICSCodes?: string | null;
  FacLat?: string | null; FacLong?: string | null; GHGFlag?: string | null; Insp5yrFlag?: string | null;
};

export type Candidate = {
  epa_registry_id: string; name: string; address: string | null; city: string | null; state: string; zip: string | null;
  lat: number; lng: number; categories: string[]; size: "large" | null; capabilities: string[];
};

const STATES = new Set("AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" "));
const KEEP_UPPER = new Set(["LLC", "INC", "USA", "US", "LP", "LLP", "DBA", "II", "III", "GM", "UBC", "TAP", "CMC", "JW", "AAM"]);
const ORDER = ["large_smelter", "secondary_smelter", "recycler", "die_casting", "shredding_sorting", "foundry"];
const CAPABILITY: Record<string, string> = {
  large_smelter: "Melting & alloying", secondary_smelter: "Melting & alloying", recycler: "Scrap collection & processing",
  die_casting: "Die casting", shredding_sorting: "Shredding & sorting", foundry: "Foundry casting",
};

const codes = (s?: string | null) => (s ?? "").split(/\s+/).filter(Boolean);

export const titleCase = (s: string) =>
  s.trim().replace(/\s+/g, " ").split(" ").map((w) => {
    const bare = w.replace(/[^A-Z0-9]/gi, "").toUpperCase();
    if (KEEP_UPPER.has(bare) || /\d/.test(w)) return w.toUpperCase();
    return w.toLowerCase().replace(/(^|[-/&(.'])([a-z])/g, (_, p, c) => p + c.toUpperCase());
  }).join(" ");

/** A record qualifies only when EPA inspected it in the last five years, it sits in the U.S. and its industry codes name an aluminum activity. */
export function classify(r: EpaRecord): Candidate | null {
  const lat = Number(r.FacLat), lng = Number(r.FacLong);
  const state = (r.FacState ?? "").toUpperCase();
  if (!r.RegistryID || !r.FacName || r.Insp5yrFlag !== "1" || !STATES.has(state)) return null;
  if (!r.FacLat || !r.FacLong || !isFinite(lat) || !isFinite(lng)) return null;

  const naics = codes(r.FacNAICSCodes), sic = codes(r.FacSICCodes);
  const name = r.FacName.toUpperCase();
  if (/\b(FIRE|RESIDUE|ORGANICS|LANDFILL|SUPERFUND)\b/.test(name)) return null;
  const secondary = naics.includes("331314");
  const scrap = naics.some((c) => c.startsWith("42393") || c.startsWith("42193")) || sic.includes("5093");
  const scrapOnly = naics.length > 0 && naics.every((c) => /^(4239|4219|562|999)/.test(c));
  const cats = new Set<string>();
  if (secondary) cats.add(r.GHGFlag === "Y" ? "large_smelter" : "secondary_smelter");
  if (scrap && (secondary || name.includes("ALUMIN"))) cats.add("recycler");
  if (naics.includes("331523") && !(sic.includes("3364") && !sic.includes("3363")) || sic.includes("3363")) cats.add("die_casting");
  if (naics.includes("331524") || sic.includes("3365")) cats.add("foundry");
  if (scrap && scrapOnly && name.includes("SHRED")) cats.add("shredding_sorting");
  if (!cats.size) return null;

  const categories = ORDER.filter((c) => cats.has(c));
  return {
    epa_registry_id: r.RegistryID, name: titleCase(r.FacName),
    address: r.FacStreet ? titleCase(r.FacStreet) : null, city: r.FacCity ? titleCase(r.FacCity) : null,
    state, zip: r.FacZip ?? null, lat, lng, categories,
    size: r.GHGFlag === "Y" ? "large" : null,
    capabilities: [...new Set(categories.map((c) => CAPABILITY[c]))],
  };
}

const STOP = new Set("THE INC LLC CORP CORPORATION CO COMPANY ALUMINUM ALUMINIUM METALS METAL RECYCLING AND USA PLANT FACILITY OPERATIONS WORKS ALLOYS ALLOY INDUSTRIES SMELTER LTD DIE CASTING CAST CASTINGS FOUNDRY DBA DIV DIVISION MFG MANUFACTURING PRODUCTS NORTH AMERICA AMERICAN SERVICE GROUP INTERNATIONAL".split(" "));
export const nameTokens = (s: string) =>
  new Set(s.toUpperCase().replace(/[’']/g, "").replace(/[^A-Z0-9]+/g, " ").split(" ").filter((t) => t.length >= 3 && !STOP.has(t)));

export const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

type Site = { name: string; lat: number; lng: number; state?: string };
/** Same plant: close together and sharing a distinctive word of the name. */
export const sameSite = (a: Site, b: Site, maxKm: number) => {
  if (a.state && b.state && a.state !== b.state) return false;
  if (km(a, b) > maxKm) return false;
  const tb = nameTokens(b.name);
  return [...nameTokens(a.name)].some((t) => tb.has(t));
};

/** One record per plant: EPA often lists the same site under several registry ids. */
export function dedupe(list: Candidate[]): Candidate[] {
  const out: Candidate[] = [];
  for (const c of list) {
    const twin = out.find((o) => o.epa_registry_id === c.epa_registry_id || sameSite(o, c, 0.5));
    if (!twin) { out.push({ ...c }); continue; }
    twin.categories = ORDER.filter((x) => twin.categories.includes(x) || c.categories.includes(x));
    twin.capabilities = [...new Set([...twin.capabilities, ...c.capabilities])];
    if (twin.categories.includes("large_smelter")) twin.categories = twin.categories.filter((x) => x !== "secondary_smelter");
    twin.size = twin.size ?? c.size;
  }
  return out;
}
