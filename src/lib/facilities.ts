export const CATEGORIES = [
  { id: "large_smelter", label: "Large smelters", color: "hsl(var(--brand))" },
  { id: "secondary_smelter", label: "Small & independent secondary smelters", color: "hsl(var(--map-orange))" },
  { id: "recycler", label: "Recyclers & scrap yards", color: "hsl(var(--foreground))" },
  { id: "die_casting", label: "Die casting", color: "hsl(var(--map-blue))" },
  { id: "shredding_sorting", label: "Shredding, sorting & separation", color: "hsl(var(--map-green))" },
  { id: "foundry", label: "Foundries & other casting", color: "hsl(var(--map-purple))" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, (typeof CATEGORIES)[number]>;

export type FacilityFilters = { hidden: string[]; state: string; size: string; material: string; capability: string };
type Filterable = { categories: string[]; state: string; size: string | null; scrap_types: string[]; capabilities: string[] };

/** Everything except the category switches, so each category can show its own total. */
export const matchesFilters = (f: Filterable, x: Omit<FacilityFilters, "hidden">) =>
  (!x.state || f.state === x.state) &&
  (!x.size || (x.size === "unclassified" ? !f.size : f.size === x.size)) &&
  (!x.material || f.scrap_types.includes(x.material)) &&
  (!x.capability || f.capabilities.includes(x.capability));

/** A facility in several categories stays on the map while any one of them is switched on. */
export const visibleCategories = (f: Pick<Filterable, "categories">, hidden: string[]) =>
  CATEGORIES.filter((c) => f.categories.includes(c.id) && !hidden.includes(c.id)).map((c) => c.id);
