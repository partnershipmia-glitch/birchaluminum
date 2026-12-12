import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Commodity = { id: string; code: string; name: string; category: string; unit: string; basis: string; source: string; source_url: string | null; sort: number };
export type PricePoint = { commodity_id: string; price: number; recorded_at: string };

export const useCommodities = () =>
  useQuery({
    queryKey: ["commodities"],
    queryFn: async () => {
      const { data, error } = await supabase.from("commodities").select("*").eq("active", true).order("sort");
      if (error) throw error;
      return data as Commodity[];
    },
  });

export type Latest = { last: { price: number; recorded_at: string }; prev?: { price: number } };

/** Newest price and the entry before it, per commodity. */
export const useLatestPrices = () =>
  useQuery({
    queryKey: ["prices", "latest"],
    queryFn: async () => {
      const { data, error } = await supabase.from("commodity_latest").select("commodity_id,price,recorded_at,prev_price");
      if (error) throw error;
      const map = new Map<string, Latest>();
      for (const r of data ?? []) {
        if (!r.commodity_id || r.price == null || !r.recorded_at) continue;
        map.set(r.commodity_id, { last: { price: Number(r.price), recorded_at: r.recorded_at }, prev: r.prev_price != null ? { price: Number(r.prev_price) } : undefined });
      }
      return map;
    },
    refetchInterval: 60000,
  });

/** Stored price history of one commodity. */
export const usePriceSeries = (commodityId: string | undefined, sinceDays: number) =>
  useQuery({
    queryKey: ["prices", "series", commodityId, sinceDays],
    enabled: !!commodityId,
    queryFn: async () => {
      const since = new Date(Date.now() - sinceDays * 864e5).toISOString();
      const { data, error } = await supabase
        .from("price_points")
        .select("commodity_id,price,recorded_at")
        .eq("commodity_id", commodityId!)
        .gte("recorded_at", since)
        .order("recorded_at")
        .limit(1000);
      if (error) throw error;
      return (data ?? []).map((p) => ({ ...p, price: Number(p.price) })) as PricePoint[];
    },
  });

export const fmtChange = (diff: number, unit: string) => {
  const sign = diff > 0 ? "+" : diff < 0 ? "−" : "±";
  const abs = Math.abs(diff);
  if (unit === "$/lb") return `${sign}${(abs * 100).toFixed(1)}¢`;
  return `${sign}$${abs.toFixed(2)}`;
};

export const fmtPrice = (v: number, unit: string) => (unit === "$/lb" ? `$${v.toFixed(3)}` : `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);

export const timeAgo = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${Math.max(1, m)}m ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};
