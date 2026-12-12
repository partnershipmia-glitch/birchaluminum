// Parses the public price list on midwestmetals.ca (two "ptp" pricing tables on the homepage).
export type ScrapItem = { code: string; name: string; unit: "$/lb" | "$/ton"; price: number; sort: number };

const TABLES = [
  { id: "ptp-2887", unit: "$/ton" as const, ferrous: true },
  { id: "ptp-2858", unit: "$/lb" as const, ferrous: false },
];
const METALS = ["Aluminum", "Brass", "Copper"];

const text = (s: string) =>
  s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#0?38;/g, "&").replace(/\s+/g, " ").trim();
const slug = (s: string) => s.toUpperCase().replace(/#/g, "").replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "");

/** "$ 325" -> 325, "$1.04" -> 1.04, "13¢" -> 0.13. Returns null when it is not a price. */
export function parsePrice(raw: string): number | null {
  const s = raw.replace(/\s+/g, "").replace(/,/g, "");
  const m = s.match(/^\$?(\d+(?:\.\d+)?)(¢?)$/);
  if (!m) return null;
  const n = Number(m[1]);
  if (!isFinite(n) || n <= 0) return null;
  return m[2] ? Math.round(n) / 100 : n;
}

export function displayName(title: string, group: string, ferrous: boolean): string {
  if (ferrous) return title;
  if (title === "Radiator" && group) return `${group} Radiator`;
  if (METALS.includes(group) && !title.toLowerCase().includes(group.toLowerCase())) return `${group} ${title}`;
  return title;
}

export function parsePriceList(html: string): ScrapItem[] {
  const out: ScrapItem[] = [];
  const seen = new Set<string>();
  for (const t of TABLES) {
    const start = html.indexOf(`id="${t.id}"`);
    if (start < 0) continue;
    const next = html.indexOf("ptp-design4-pricingtable", start);
    const seg = html.slice(start, next > 0 ? next : undefined);
    const re = /ptp-design4-front">\s*<div class="ptp-design4-title[^"]*">([\s\S]*?)<\/div>\s*<div class="ptp-design4-price[^"]*">([\s\S]*?)<\/div>\s*<div class="ptp-design4-description">([\s\S]*?)<\/div>/g;
    let i = 0;
    for (const m of seg.matchAll(re)) {
      const title = text(m[1]), group = text(m[3]);
      const price = parsePrice(text(m[2]));
      i++;
      if (!title || price == null) continue;
      const code = t.ferrous ? `MW-FE-${slug(title)}` : `MW-${slug(group || "NF")}-${slug(title)}`;
      if (seen.has(code)) continue;
      seen.add(code);
      // Non-ferrous (aluminum first on the site) leads; ferrous follows.
      out.push({ code, name: displayName(title, group, t.ferrous), unit: t.unit, price, sort: (t.ferrous ? 300 : 100) + i });
    }
  }
  return out;
}
