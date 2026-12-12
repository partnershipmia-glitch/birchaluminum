import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { assess, emailDomain, normName, normPhone, websiteHost } from "./checks.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const timed = async (url: string, ms = 8000) => {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { signal: ctl.signal, redirect: "follow", headers: { "User-Agent": "BirchAluminumMarketplace/1.0" } }); }
  finally { clearTimeout(t); }
};

// Only plain public hostnames are fetched: no IP literals, localhost or internal names.
const publicHost = (h: string) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h) && !/^\d+(\.\d+){3}$/.test(h) && !/(^|\.)(localhost|local|internal|lan)$/.test(h);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const auth = req.headers.get("Authorization") ?? "";
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: u, error: uErr } = await userClient.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
  if (uErr || !u?.user) return json({ error: "Not signed in" }, 401);

  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: c } = await db.from("marketplace_companies").select("*").eq("user_id", u.user.id).maybeSingle();
  if (!c) return json({ error: "No business application found" }, 404);

  // one automatic check per application every 2 minutes
  const { data: last } = await db.from("marketplace_verifications").select("created_at").eq("company_id", c.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (last && Date.now() - new Date(last.created_at).getTime() < 120000) return json({ ok: true });

  const host = websiteHost(c.website);
  let websiteReachable: boolean | null = null;
  if (host) {
    websiteReachable = false;
    if (publicHost(host)) { try { const r = await timed(`https://${host}/`); await r.body?.cancel(); websiteReachable = r.status < 500; } catch { websiteReachable = false; } }
  }

  let zip: { found: boolean; state?: string; places?: string[] } | null = null;
  try {
    const r = await timed(`https://api.zippopotam.us/us/${c.zip.slice(0, 5)}`);
    if (r.status === 404) { await r.body?.cancel(); zip = { found: false }; }
    else if (r.ok) {
      const z = await r.json();
      zip = { found: true, state: z.places?.[0]?.["state abbreviation"], places: (z.places ?? []).map((p: Record<string, string>) => p["place name"]) };
    } else await r.body?.cancel();
  } catch { zip = null; }

  const { data: others } = await db.from("marketplace_companies").select("legal_name,phone,website,business_email").neq("id", c.id).limit(5000);
  const dup = new Set<string>();
  const dom = emailDomain(c.business_email);
  for (const o of others ?? []) {
    if (normName(o.legal_name) === normName(c.legal_name)) dup.add("company name");
    if (normPhone(o.phone) === normPhone(c.phone)) dup.add("phone number");
    if (host && websiteHost(o.website) === host) dup.add("website");
    if (o.business_email.trim().toLowerCase() === c.business_email.trim().toLowerCase()) dup.add("business email");
    else if (host && dom === host && emailDomain(o.business_email) === dom) dup.add("email domain");
  }

  const result = assess(c, { emailConfirmed: !!u.user.email_confirmed_at, websiteReachable, zip, duplicates: [...dup] });
  const { error } = await db.from("marketplace_verifications").insert({ company_id: c.id, checks: result.checks, flags: result.flags });
  if (error) { console.error("verify-company", error.message); return json({ error: "Could not store verification" }, 500); }
  return json({ ok: true });
});
