// Monthly refresh of the map's facility directory from EPA's public facility registry (ECHO).
// Adds newly listed aluminum plants, refreshes registry records, and links registry ids to
// individually reviewed plants without overwriting what was reviewed by hand.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
import { classify, dedupe, sameSite, type Candidate, type EpaRecord } from "./classify.ts";

const JOB = "sync-facilities";
const ECHO = "https://echodata.epa.gov/echo/echo_rest_services";
const COLUMNS = "1,2,3,4,5,6,15,17,19,20,105,163";
// Secondary aluminum smelting, nonferrous die casting, aluminum foundries, and scrap dealers named for aluminum or shredding.
const QUERIES = ["p_ncs=331314", "p_ncs=331523", "p_ncs=331524", "p_ncs=423930&p_fn=ALUMIN", "p_ncs=423930&p_fn=SHRED"];
const MIN_SITES = 200; // fewer means the registry answered wrongly: keep the directory as it is
const report = (id: string) => `https://echo.epa.gov/detailed-facility-report?fid=${id}`;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function echo(path: string) {
  const res = await fetch(`${ECHO}.${path}`, { headers: { "User-Agent": "BirchAluminumMonitor/1.0 (+https://birchaluminum.com)" } });
  if (!res.ok) throw new Error(`EPA registry answered ${res.status}`);
  return (await res.json())?.Results;
}

async function fetchQuery(q: string): Promise<EpaRecord[]> {
  const head = await echo(`get_facilities?output=JSON&p_act=Y&${q}`);
  if (!head?.QueryID) throw new Error(`EPA registry gave no result for ${q}`);
  const total = Number(head.QueryRows ?? 0), out: EpaRecord[] = [];
  for (let page = 1; out.length < total && page <= 20; page++) {
    const r = await echo(`get_qid?output=JSON&qid=${head.QueryID}&pageno=${page}&responseset=500&qcolumns=${COLUMNS}`);
    const rows: EpaRecord[] = r?.Facilities ?? [];
    if (!rows.length) break;
    out.push(...rows);
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const denied = authenticateCronRequest(req);
  if (denied) return denied;

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const now = new Date(), today = now.toISOString().slice(0, 10);
  const { data: st } = await db.from("job_state").select("*").eq("job", JOB).maybeSingle();
  if (st?.locked_until && new Date(st.locked_until) > now) return json({ skipped: "locked" });
  await db.from("job_state").upsert({ job: JOB, locked_until: new Date(now.getTime() + 10 * 60000).toISOString(), last_run: st?.last_run ?? null, paused_reason: st?.paused_reason ?? null });

  let problem: string | null = null, lastRun: string | null = st?.last_run ?? null;
  const result = { found: 0, added: 0, refreshed: 0, linked: 0 };
  try {
    const raw: EpaRecord[] = [];
    for (const q of QUERIES) raw.push(...await fetchQuery(q));
    const sites = dedupe(raw.map(classify).filter((c): c is Candidate => !!c));
    result.found = sites.length;
    if (sites.length < MIN_SITES) throw new Error(`only ${sites.length} qualifying sites returned by the EPA registry`);

    type Row = { id: string; name: string; company: string; state: string; lat: number; lng: number; epa_registry_id: string | null; verification: string; source_urls: string[] };
    const existing: Row[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from("facilities").select("id,name,company,state,lat,lng,epa_registry_id,verification,source_urls").order("id").range(from, from + 999);
      if (error) throw new Error(error.message);
      existing.push(...(data ?? []) as Row[]);
      if ((data ?? []).length < 1000) break;
    }
    const reviewed = existing.filter((e) => e.verification === "verified");
    const known = new Set(existing.filter((e) => e.verification === "registry").map((e) => e.epa_registry_id));

    const upserts: Record<string, unknown>[] = [];
    for (const s of sites) {
      // A plant reviewed by hand keeps its own details; only the registry link and the check date are refreshed.
      const mine = reviewed.find((e) => e.epa_registry_id === s.epa_registry_id)
        ?? reviewed.find((e) => !e.epa_registry_id && sameSite({ name: `${e.name} ${e.company}`, lat: e.lat, lng: e.lng, state: e.state }, s, 15));
      if (mine) {
        const link = report(s.epa_registry_id);
        const { error } = await db.from("facilities").update({
          epa_registry_id: s.epa_registry_id, verified_at: today, address: s.address, zip: s.zip,
          source_urls: mine.source_urls.includes(link) ? mine.source_urls : [...mine.source_urls, link],
        }).eq("id", mine.id);
        if (error) throw new Error(error.message);
        mine.epa_registry_id = s.epa_registry_id;
        result.linked++;
        continue;
      }
      known.has(s.epa_registry_id) ? result.refreshed++ : result.added++;
      upserts.push({
        ...s, company: s.name, kind: "other", status: "operating", activity_status: "operating",
        verification: "registry", verified_at: today, source_urls: [report(s.epa_registry_id)],
      });
    }
    for (let i = 0; i < upserts.length; i += 200) {
      const { error } = await db.from("facilities").upsert(upserts.slice(i, i + 200), { onConflict: "epa_registry_id" });
      if (error) throw new Error(error.message);
    }
    lastRun = now.toISOString();
  } catch (e) {
    problem = e instanceof Error ? e.message : String(e);
    console.error(JOB, problem);
  } finally {
    await db.from("job_state").upsert({ job: JOB, locked_until: null, paused_reason: problem, last_run: lastRun });
  }
  return problem ? json({ error: problem }, 502) : json(result);
});
