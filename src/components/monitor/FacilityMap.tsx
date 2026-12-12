import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ComposableMap, Geographies, Geography, Marker, ZoomableGroup } from "react-simple-maps";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import statesTopo from "us-atlas/states-10m.json";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CATEGORIES, CATEGORY_BY_ID, matchesFilters, visibleCategories, type CategoryId } from "@/lib/facilities";

type FacilityStatus = "operating" | "construction" | "idled" | "closed";

type Facility = {
  id: string;
  name: string;
  company: string;
  kind: "smelter" | "recycler" | "other";
  categories: string[];
  address: string | null;
  zip: string | null;
  phone: string | null;
  email: string | null;
  size: string | null;
  scrap_types: string[];
  capabilities: string[];
  alloys: string | null;
  source_urls: string[];
  verified_at: string | null;
  verification: string;
  status: string;
  activity_status: string | null;
  city: string | null;
  state: string;
  lat: number;
  lng: number;
  capacity: string | null;
  annual_capacity_lb: number | null;
  capacity_source_url: string | null;
  products: string | null;
  completion: string | null;
  website: string | null;
  linkedin: string | null;
};

type MapPosition = { coordinates: [number, number]; zoom: number };

const DEFAULT_POSITION: MapPosition = { coordinates: [-96, 38], zoom: 1 };
const STATUS_OPTIONS: Array<"all" | FacilityStatus> = ["all", "operating", "construction", "idled", "closed"];

const facilityStatus = (facility: Facility): FacilityStatus => {
  const detailed = facility.activity_status;
  if (detailed === "construction" || detailed === "idled" || detailed === "closed") return detailed;
  return "operating";
};

const statusLabel = (status: FacilityStatus) => {
  if (status === "construction") return "Under construction";
  return status.charAt(0).toUpperCase() + status.slice(1);
};

const formatCapacity = (value: number) => {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B lb/yr`;
  return `${Math.round(value / 1_000_000).toLocaleString()}M lb/yr`;
};

const FacilityMap = () => {
  const [params, setParams] = useSearchParams();
  const hidden = useMemo(() => (params.get("hide") ?? "").split(",").filter(Boolean), [params]);
  const filters = { state: params.get("state") ?? "", size: params.get("size") ?? "", material: params.get("material") ?? "", capability: params.get("capability") ?? "" };
  const status = (STATUS_OPTIONS.includes(params.get("status") as FacilityStatus) ? params.get("status") : "all") as "all" | FacilityStatus;
  const setParam = (key: string, value: string) =>
    setParams((prev) => { const next = new URLSearchParams(prev); value ? next.set(key, value) : next.delete(key); return next; }, { replace: true, preventScrollReset: true });
  const setStatus = (value: string) => setParam("status", value === "all" ? "" : value);
  const toggleCategory = (id: CategoryId) =>
    setParam("hide", (hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id]).join(","));
  const [selected, setSelected] = useState<Facility | null>(null);
  const [stateName, setStateName] = useState("United States");
  const [position, setPosition] = useState<MapPosition>(DEFAULT_POSITION);
  const { data = [] } = useQuery({
    queryKey: ["facilities"],
    queryFn: async () => {
      const rows = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from("facilities").select("*").eq("hidden", false).order("verification").order("id").range(from, from + 999);
        if (error) throw error;
        rows.push(...(data ?? []));
        if ((data ?? []).length < 1000) break;
      }
      return rows.map((facility) => ({
        ...facility,
        annual_capacity_lb: facility.annual_capacity_lb === null ? null : Number(facility.annual_capacity_lb),
      })) as Facility[];
    },
  });

  const { state: fState, size: fSize, material: fMaterial, capability: fCapability } = filters;
  const filtered = useMemo(
    () => data.filter((facility) =>
      matchesFilters(facility, { state: fState, size: fSize, material: fMaterial, capability: fCapability }) &&
      (status === "all" || facilityStatus(facility) === status)),
    [data, fState, fSize, fMaterial, fCapability, status],
  );
  const shown = useMemo(() => filtered.filter((facility) => visibleCategories(facility, hidden).length > 0), [filtered, hidden]);
  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c.id, filtered.filter((f) => f.categories.includes(c.id)).length])), [filtered]);
  const options = useMemo(() => ({
    states: [...new Set(data.map((f) => f.state))].sort(),
    materials: [...new Set(data.flatMap((f) => f.scrap_types))].sort(),
    capabilities: [...new Set(data.flatMap((f) => f.capabilities))].sort(),
  }), [data]);
  const colorsOf = (facility: Facility) => {
    const ids = visibleCategories(facility, hidden);
    return (ids.length ? ids : (facility.categories as CategoryId[])).map((id) => CATEGORY_BY_ID[id]?.color ?? "hsl(var(--foreground))");
  };
  const selectClass = "h-8 rounded-none border border-border bg-background px-2 text-[11px] font-bold uppercase tracking-wider";

  const summaries = useMemo(() => (["smelter", "recycler"] as const).map((summaryKind) => {
    const operating = shown.filter((facility) => facility.kind === summaryKind && facilityStatus(facility) === "operating");
    const withCapacity = operating.filter((facility) => facility.annual_capacity_lb !== null);
    return {
      kind: summaryKind,
      sites: operating.length,
      knownSites: withCapacity.length,
      capacity: withCapacity.reduce((total, facility) => total + (facility.annual_capacity_lb ?? 0), 0),
    };
  }), [shown]);

  const chip = (active: boolean) =>
    `h-8 rounded-none border px-3 text-[11px] font-bold uppercase tracking-wider transition-colors ${
      active ? "border-foreground bg-foreground text-background" : "border-border bg-background text-muted-foreground hover:text-foreground"
    }`;

  const setZoom = (nextZoom: number) => {
    setPosition((current) => ({ ...current, zoom: Math.max(1, Math.min(7, nextZoom)) }));
  };

  return (
    <section className="border border-border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <div>
          <h2 className="text-lg font-bold uppercase tracking-wider">U.S. Aluminum Capacity Map</h2>
          <p className="text-xs text-muted-foreground">Use a touchpad or mouse wheel to zoom. Drag to pan and select a site for details. Switch categories on and off in the legend below the map.</p>
        </div>
      </div>

      <div className="grid border-b border-border sm:grid-cols-2">
        {summaries.map((summary) => (
          <div key={summary.kind} className="flex items-end justify-between gap-4 p-4 first:border-b first:border-border sm:first:border-b-0 sm:first:border-r">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Operating {summary.kind}s</p>
              <p className="mt-1 text-2xl font-bold">{summary.capacity > 0 ? formatCapacity(summary.capacity) : "Not quantified"}</p>
              <p className="text-[11px] text-muted-foreground">Known public annual capacity · {summary.knownSites} quantified</p>
            </div>
            <p className="text-right text-sm font-bold">{summary.sites}<br /><span className="text-[10px] uppercase text-muted-foreground">sites</span></p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-1 border-b border-border p-3">
        {STATUS_OPTIONS.map((value) => (
          <Button key={value} type="button" className={chip(status === value)} onClick={() => setStatus(value)}>
            {value === "all" ? "Any status" : statusLabel(value)}
          </Button>
        ))}
        <div className="flex flex-wrap gap-1 sm:ml-auto">
          <select aria-label="State" className={selectClass} value={filters.state} onChange={(e) => setParam("state", e.target.value)}>
            <option value="">All states</option>
            {options.states.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select aria-label="Company size" className={selectClass} value={filters.size} onChange={(e) => setParam("size", e.target.value)}>
            <option value="">Any size</option>
            <option value="large">Large</option>
            <option value="small">Small & independent</option>
            <option value="unclassified">Size not classified</option>
          </select>
          <select aria-label="Material type" className={selectClass} value={filters.material} onChange={(e) => setParam("material", e.target.value)}>
            <option value="">Any material</option>
            {options.materials.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select aria-label="Processing capability" className={selectClass} value={filters.capability} onChange={(e) => setParam("capability", e.target.value)}>
            <option value="">Any capability</option>
            {options.capabilities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="relative h-[330px] touch-none overflow-hidden bg-secondary sm:h-[410px]">
          <ComposableMap projection="geoAlbersUsa" width={980} height={520} className="h-full w-full cursor-grab active:cursor-grabbing">
            <ZoomableGroup
              center={position.coordinates}
              zoom={position.zoom}
              minZoom={1}
              maxZoom={7}
              translateExtent={[[0, 0], [980, 520]]}
              onMoveEnd={({ coordinates, zoom }) => setPosition({ coordinates: coordinates as [number, number], zoom })}
            >
              <Geographies geography={statesTopo}>
                {({ geographies }) => geographies.map((geography) => {
                  const name = typeof geography.properties?.name === "string" ? geography.properties.name : "United States";
                  return (
                    <Geography
                      key={geography.rsmKey}
                      geography={geography}
                      onMouseEnter={() => setStateName(name)}
                      onMouseLeave={() => setStateName("United States")}
                      style={{
                        default: { fill: "hsl(var(--background))", stroke: "hsl(var(--border))", strokeWidth: 0.8 / position.zoom, outline: "none" },
                        hover: { fill: "hsl(var(--muted))", stroke: "hsl(var(--foreground))", strokeWidth: 1 / position.zoom, outline: "none" },
                        pressed: { fill: "hsl(var(--muted))", outline: "none" },
                      }}
                    />
                  );
                })}
              </Geographies>
              {shown.map((facility) => {
                const [color, secondColor] = colorsOf(facility);
                const light = facility.categories.includes("large_smelter") && color === CATEGORY_BY_ID.large_smelter.color;
                const detailedStatus = facilityStatus(facility);
                const outlined = detailedStatus !== "operating";
                const active = selected?.id === facility.id;
                const radius = (active ? 9 : facility.verification === "verified" ? 6.5 : 4.5) / Math.sqrt(position.zoom);
                return (
                  <Marker key={facility.id} coordinates={[facility.lng, facility.lat]} onClick={() => setSelected(facility)} style={{ default: { cursor: "pointer" }, hover: { cursor: "pointer" }, pressed: {} }}>
                    {detailedStatus === "construction" && (
                      <circle r={14 / Math.sqrt(position.zoom)} fill="none" stroke={color} strokeWidth={1.5 / position.zoom} strokeDasharray={`${3 / position.zoom} ${3 / position.zoom}`} />
                    )}
                    {secondColor && <circle r={radius + 2.5 / Math.sqrt(position.zoom)} fill="none" stroke={secondColor} strokeWidth={1.8 / position.zoom} />}
                    <circle
                      r={radius}
                      fill={outlined ? "hsl(var(--background))" : color}
                      stroke={light ? "hsl(var(--foreground))" : outlined ? color : "hsl(var(--background))"}
                      strokeWidth={(outlined ? 2.5 : 1) / position.zoom}
                      opacity={detailedStatus === "closed" ? 0.45 : detailedStatus === "idled" ? 0.65 : 1}
                    />
                  </Marker>
                );
              })}
            </ZoomableGroup>
          </ComposableMap>

          <div className="absolute left-3 top-3 bg-background/95 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Viewing</p>
            <p className="text-sm font-bold">{stateName}</p>
          </div>
          <div className="absolute right-3 top-3 flex flex-col gap-1">
            <Button type="button" variant="outline" size="icon" className="h-9 w-9 bg-background" onClick={() => setZoom(position.zoom * 1.5)} aria-label="Zoom in" title="Zoom in"><ZoomIn /></Button>
            <Button type="button" variant="outline" size="icon" className="h-9 w-9 bg-background" onClick={() => setZoom(position.zoom / 1.5)} aria-label="Zoom out" title="Zoom out"><ZoomOut /></Button>
            <Button type="button" variant="outline" size="icon" className="h-9 w-9 bg-background" onClick={() => setPosition(DEFAULT_POSITION)} aria-label="Reset map" title="Reset map"><RotateCcw /></Button>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border p-5 lg:border-l lg:border-t-0">
          {selected ? (
            <div className="space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                {statusLabel(facilityStatus(selected))}{selected.size ? ` · ${selected.size === "large" ? "Large" : "Small & independent"}` : ""}
              </p>
              <ul className="flex flex-wrap gap-x-3 gap-y-1">
                {selected.categories.map((id) => CATEGORY_BY_ID[id as CategoryId] && (
                  <li key={id} className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-foreground" style={{ backgroundColor: CATEGORY_BY_ID[id as CategoryId].color }} />
                    {CATEGORY_BY_ID[id as CategoryId].label}
                  </li>
                ))}
              </ul>
              <h3 className="text-xl font-bold leading-tight">{selected.name}</h3>
              <p className="text-sm text-muted-foreground">
                {selected.company !== selected.name ? `${selected.company} — ` : ""}{selected.address ? `${selected.address}, ` : ""}{selected.city ? `${selected.city}, ` : ""}{selected.state}{selected.zip ? ` ${selected.zip}` : ""}
              </p>
              <dl className="space-y-2 text-sm">
                {selected.capacity && <div><dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Public capacity</dt><dd className="font-bold">{selected.capacity}</dd></div>}
                {selected.products && <div><dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Products</dt><dd className="font-bold">{selected.products}</dd></div>}
                {selected.alloys && <div><dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Alloys</dt><dd className="font-bold">{selected.alloys}</dd></div>}
                {selected.capabilities.length > 0 && <div><dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Activities</dt><dd className="font-bold">{selected.capabilities.join(" · ")}</dd></div>}
                {selected.scrap_types.length > 0 && <div><dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Scrap processed</dt><dd className="font-bold">{selected.scrap_types.join(" · ")}</dd></div>}
                {(selected.phone || selected.email) && <div><dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Contact</dt><dd className="font-bold">{[selected.phone, selected.email].filter(Boolean).join(" · ")}</dd></div>}
                {selected.completion && <div><dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Expected completion</dt><dd className="font-bold">{selected.completion}</dd></div>}
              </dl>
              <div className="flex flex-wrap gap-2 pt-2">
                {selected.website && <Button asChild className="h-auto rounded-none bg-brand px-3 py-2 text-xs font-bold uppercase tracking-wider text-primary hover:bg-brand/90"><a href={selected.website} target="_blank" rel="noopener noreferrer">Website ↗</a></Button>}
                {selected.linkedin && <Button asChild variant="outline" className="h-auto rounded-none border-foreground px-3 py-2 text-xs font-bold uppercase tracking-wider"><a href={selected.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></Button>}
                {selected.capacity_source_url && <Button asChild variant="link" className="h-auto px-0 text-xs font-bold"><a href={selected.capacity_source_url} target="_blank" rel="noopener noreferrer">Capacity source ↗</a></Button>}
              </div>
              <div className="space-y-1 text-[11px] text-muted-foreground">
                {selected.source_urls.length > 0 && (
                  <p>Sources: {selected.source_urls.map((url, i) => (
                    <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="mr-2 font-bold text-foreground underline">
                      {url.includes("echo.epa.gov") ? "EPA record" : `Source ${i + 1}`} ↗
                    </a>
                  ))}</p>
                )}
                {selected.verified_at && <p>Last checked {new Date(`${selected.verified_at}T12:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</p>}
                {selected.verification === "registry" && <p>Listed in EPA's facility registry and inspected within the last five years. Not individually reviewed by Birch.</p>}
              </div>
              <Button type="button" variant="ghost" className="h-auto px-0 text-xs font-bold uppercase" onClick={() => setSelected(null)}>Back to site list</Button>
            </div>
          ) : (
            <div className="space-y-3 text-sm text-muted-foreground">
              <p className="font-bold text-foreground">{shown.length} sites shown</p>
              <ul className="max-h-[300px] space-y-1 overflow-auto">
                {shown.map((facility) => (
                  <li key={facility.id}>
                    <Button type="button" variant="ghost" onClick={() => setSelected(facility)} className="h-auto w-full justify-start rounded-none px-0 py-1 text-left font-normal hover:bg-transparent hover:text-foreground">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-foreground" style={{ backgroundColor: colorsOf(facility)[0] }} />
                      <span className="truncate">{facility.name}</span>
                      <span className="ml-auto text-[10px] uppercase">{facility.state}</span>
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="text-[11px]">Totals include only operating sites with a public plant-specific figure. Missing figures are not estimated.</p>
            </div>
          )}
        </aside>
      </div>

      <div className="flex flex-wrap items-center gap-1 border-t border-border p-3" role="group" aria-label="Facility categories">
        {CATEGORIES.map((category) => {
          const on = !hidden.includes(category.id);
          return (
            <Button
              key={category.id}
              type="button"
              variant="outline"
              aria-pressed={on}
              onClick={() => toggleCategory(category.id)}
              className={`h-auto min-h-8 max-w-full whitespace-normal rounded-none px-3 py-1.5 text-left text-[11px] font-bold uppercase tracking-wider ${on ? "border-foreground" : "border-border text-muted-foreground line-through"}`}
            >
              <span className="h-3 w-3 shrink-0 rounded-full border border-foreground" style={{ backgroundColor: on ? category.color : "transparent" }} />
              {category.label}
              <span className="tabular-nums no-underline">({counts[category.id] ?? 0})</span>
            </Button>
          );
        })}
        <span className="ml-auto flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <span className="h-3 w-3 rounded-full border-2 border-dashed border-foreground" />Non-operating · outer ring = second category
        </span>
      </div>
    </section>
  );
};

export default FacilityMap;