import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
import { parsePriceList } from "./parse.ts";

const JOB = "fetch-scrap-prices";
const SOURCE_URL = "https://midwestmetals.ca/";
const SOURCE = "Midwest Metals posted yard buying price (midwestmetals.ca)";
const BASIS = "Creemore, Ontario · yard buying · CAD";
const MIN_ITEMS = 20; // fewer means the page layout changed: keep the last good prices instead
const MIN_GAP_MS = 12 * 3600000; // one snapshot per day

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const denied = authenticateCronRequest(req);
  if (denied) return denied;

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const now = new Date();
  const { data: st } = await db.from("job_state").select("*").eq("job", JOB).maybeSingle();
  if (st?.locked_until && new Date(st.locked_until) > now) return json({ skipped: "locked" });
  if (st?.last_run && now.getTime() - new Date(st.last_run).getTime() < MIN_GAP_MS) return json({ skipped: "recent" });
  await db.from("job_state").upsert({ job: JOB, locked_until: new Date(now.getTime() + 5 * 60000).toISOString(), last_run: st?.last_run ?? null, paused_reason: st?.paused_reason ?? null });

  let lastRun: string | null = st?.last_run ?? null;
  let problem: string | null = null;
  let saved = 0;
  try {
    const res = await fetch(SOURCE_URL, { headers: { "User-Agent": "Mozilla/5.0 (compatible; BirchAluminumMonitor/1.0; +https://birchaluminum.com)" } });
    if (!res.ok) throw new Error(`midwestmetals.ca answered ${res.status}`);
    const items = parsePriceList(await res.text());
    if (items.length < MIN_ITEMS) throw new Error(`only ${items.length} prices found on midwestmetals.ca`);

    const { data: rows, error: cErr } = await db.from("commodities")
      .upsert(items.map((i) => ({ code: i.code, name: i.name, category: "Scrap", unit: i.unit, basis: BASIS, source: SOURCE, source_url: SOURCE_URL, sort: i.sort })), { onConflict: "code" })
      .select("id,code");
    if (cErr) throw new Error(cErr.message);
    const idByCode = new Map((rows ?? []).map((r) => [r.code, r.id]));
    const recorded_at = now.toISOString();
    const points = items.filter((i) => idByCode.has(i.code)).map((i) => ({ commodity_id: idByCode.get(i.code)!, price: i.price, recorded_at, note: "midwestmetals.ca" }));
    const { error: pErr } = await db.from("price_points").insert(points);
    if (pErr) throw new Error(pErr.message);
    saved = points.length;
    lastRun = recorded_at;
  } catch (e) {
    problem = e instanceof Error ? e.message : String(e);
    console.error(JOB, problem);
  } finally {
    await db.from("job_state").upsert({ job: JOB, locked_until: null, paused_reason: problem, last_run: lastRun });
  }
  return problem ? json({ error: problem }, 502) : json({ saved });
});
