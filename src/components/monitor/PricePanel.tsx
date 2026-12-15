import { useMemo, useState } from "react";
import { isUnverifiedMidwestPrice, MIDWEST_PRICE_NOTICE } from "@/lib/pricePublication";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useCommodities, useLatestPrices, usePriceSeries, type Latest, fmtChange, fmtPrice, timeAgo } from "./useMonitorData";

const RANGES = { "1D": 1, "1W": 7, "1M": 30, "3M": 90, "1Y": 365 } as const;
type Range = keyof typeof RANGES;

const PricePanel = () => {
  const { data: allCommodities = [] } = useCommodities();
  const commodities = allCommodities.filter((c) => !isUnverifiedMidwestPrice(c));
  const { data: latest = new Map<string, Latest>() } = useLatestPrices();
  const [range, setRange] = useState<Range>("1M");
  const [selId, setSelId] = useState<string | null>(null);
  const sel = commodities.find((c) => c.id === selId) ?? commodities[0];
  const { data: points = [] } = usePriceSeries(sel?.id, RANGES[range]);
  const series = useMemo(() => points.map((p) => ({ t: new Date(p.recorded_at).getTime(), price: p.price })), [points]);
  const selLatest = sel ? latest.get(sel.id) : undefined;
  const lastUpdate = useMemo(() => {
    let max = "";
    for (const c of allCommodities) {
      if (isUnverifiedMidwestPrice(c)) continue;
      const l = latest.get(c.id);
      if (l && l.last.recorded_at > max) max = l.last.recorded_at;
    }
    return max;
  }, [latest, allCommodities]);

  const first = series[0]?.price, last = selLatest?.last.price ?? series[series.length - 1]?.price;

  return (
    <section className="border border-border bg-background">
      <div className="border-b border-border p-4">
        <h2 className="text-sm font-bold uppercase tracking-wider">Market Prices</h2>
        <p className="mt-1 text-[11px] text-muted-foreground">
          {lastUpdate ? <>Last collected: <b className="text-foreground">{new Date(lastUpdate).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</b> · source freshness not established by collection time</> : "No verified numeric quotes available"}
        </p>
        <p className="mt-3 text-xs text-muted-foreground">{MIDWEST_PRICE_NOTICE} <a href="https://midwestmetals.ca/price-list/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Check the source price list</a>.</p>
      </div>
      {sel && (
        <div className="p-4">
          <p className="font-bold">{sel.name}</p>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {sel.unit} · {sel.basis} ·{" "}
            {sel.source_url ? <a href={sel.source_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">{sel.source}</a> : sel.source}
          </p>
          {selLatest && <p className="mt-1 text-[11px] text-muted-foreground">Latest observation collected {new Date(selLatest.last.recorded_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}; verify the quote date with the source.</p>}
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold">{last != null ? fmtPrice(last, sel.unit) : "—"}</span>
            {first != null && last != null && series.length > 1 && (
              <span className="font-mono text-xs font-bold">{fmtChange(last - first, sel.unit)} ({(((last - first) / first) * 100).toFixed(2)}%) {range}</span>
            )}
          </div>
          <div className="mt-3 flex gap-1">
            {(Object.keys(RANGES) as Range[]).map((r) => (
              <button key={r} onClick={() => setRange(r)} className={`px-2 py-1 text-[11px] font-bold border ${range === r ? "bg-foreground text-background border-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>{r}</button>
            ))}
          </div>
          <div className="mt-3 h-44">
            {series.length > 1 ? (
              <ResponsiveContainer>
                <LineChart data={series}>
                  <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} scale="time" tickFormatter={(t) => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" })} tick={{ fontSize: 10 }} />
                  <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10 }} width={44} />
                  <Tooltip labelFormatter={(t) => new Date(t as number).toLocaleString()} formatter={(v: number) => fmtPrice(v, sel.unit)} />
                  <Line dataKey="price" stroke="hsl(var(--foreground))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-center text-xs text-muted-foreground">History is building — one price is stored per day. The chart appears after the second daily update.</p>
            )}
          </div>
        </div>
      )}
      <ul className="max-h-[30rem] overflow-y-auto border-t border-border text-sm">
        {commodities.map((c) => {
          const l = latest.get(c.id);
          const diff = l?.prev ? l.last.price - l.prev.price : 0;
          return (
            <li key={c.id}>
              <button onClick={() => setSelId(c.id)} className={`flex w-full items-center gap-2 border-b border-border/60 px-4 py-2 text-left hover:bg-secondary ${sel?.id === c.id ? "bg-secondary" : ""}`}>
                <span className="flex-1 truncate">
                  <span className="block font-bold">{c.name}</span>
                  <span className="block text-[10px] uppercase text-muted-foreground">{l ? `collected ${timeAgo(l.last.recorded_at)}` : "awaiting entry"}</span>
                </span>
                <span className="text-right font-mono text-xs">
                  <span className="block font-bold">{l ? fmtPrice(l.last.price, c.unit) : "—"}</span>
                  {l?.prev && <span className="block">{diff > 0 ? "▲" : diff < 0 ? "▼" : "■"} {fmtChange(diff, c.unit)}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default PricePanel;
