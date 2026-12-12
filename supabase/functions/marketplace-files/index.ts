// Hands out short-lived links to listing photos and documents.
// Which files a caller may see is decided by the database rules on marketplace_listing_files
// (visible listings for visitors, own listings for owners, everything for administrators);
// storage itself is never readable by the public.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const Body = z.object({ listing_ids: z.array(z.string().uuid()).min(1).max(200) });
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);

  const url = Deno.env.get("SUPABASE_URL")!;
  const auth = req.headers.get("Authorization") ?? "";
  const isUserToken = /^Bearer [^.\s]+\.[^.\s]+\.[^.\s]+$/.test(auth);
  // Read as the caller, so row-level rules decide what is visible.
  const asCaller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, isUserToken ? { global: { headers: { Authorization: auth } } } : {});
  const { data: files, error } = await asCaller.from("marketplace_listing_files")
    .select("id,listing_id,path,name,kind,created_at").in("listing_id", parsed.data.listing_ids).order("created_at").limit(2400);
  if (error) { console.error("marketplace-files", error.message); return json({ error: "Files could not be loaded" }, 500); }
  if (!files?.length) return json({ files: [] });

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: signed, error: sErr } = await admin.storage.from("marketplace").createSignedUrls(files.map((f) => f.path), 3600);
  if (sErr) { console.error("marketplace-files", sErr.message); return json({ error: "Files could not be loaded" }, 500); }
  const byPath = new Map((signed ?? []).filter((s) => s.signedUrl && s.path).map((s) => [s.path!, s.signedUrl]));
  return json({ files: files.map((f) => ({ ...f, url: byPath.get(f.path) ?? "" })) });
});
