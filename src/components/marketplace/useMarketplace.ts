import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BUCKET, safeSearch, type Company, type Listing, type ListingFile } from "@/lib/marketplace";

export type Filters = { type: string; material: string; alloy: string; state: string; pmin: string; pmax: string; qmin: string; q: string };

export const signedUrls = async (paths: string[]) => {
  if (!paths.length) return new Map<string, string>();
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
  return new Map((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path!, d.signedUrl]));
};

export const usePublicListings = (f: Filters) =>
  useQuery({
    queryKey: ["mp", "public", f],
    queryFn: async () => {
      let q = supabase.from("marketplace_listings").select("*").eq("status", "published").gt("expires_at", new Date().toISOString());
      if (f.type) q = q.eq("type", f.type);
      if (f.material) q = q.eq("material", f.material);
      if (f.state) q = q.eq("state", f.state);
      const alloy = safeSearch(f.alloy);
      if (alloy) q = q.ilike("alloy", `%${alloy}%`);
      if (f.pmin && !isNaN(Number(f.pmin))) q = q.gte("price_per_lb", Number(f.pmin));
      if (f.pmax && !isNaN(Number(f.pmax))) q = q.lte("price_per_lb", Number(f.pmax));
      if (f.qmin && !isNaN(Number(f.qmin))) q = q.gte("quantity_lb", Number(f.qmin));
      const s = safeSearch(f.q);
      if (s) q = q.or(`alloy.ilike.%${s}%,specs.ilike.%${s}%,city.ilike.%${s}%,delivery_terms.ilike.%${s}%`);
      const { data, error } = await q.order("published_at", { ascending: false }).limit(200);
      if (error) throw error;
      const listings = (data ?? []) as Listing[];
      const ids = listings.map((l) => l.id);
      const thumbs = new Map<string, string>();
      if (ids.length) {
        const { data: files } = await supabase.from("marketplace_listing_files").select("listing_id,path").eq("kind", "photo").in("listing_id", ids).order("created_at");
        const first = new Map<string, string>();
        for (const fl of files ?? []) if (!first.has(fl.listing_id)) first.set(fl.listing_id, fl.path);
        const urls = await signedUrls([...first.values()]);
        for (const [id, p] of first) { const u = urls.get(p); if (u) thumbs.set(id, u); }
      }
      return { listings, thumbs };
    },
  });

export const useListing = (id: string | undefined) =>
  useQuery({
    queryKey: ["mp", "listing", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("marketplace_listings").select("*").eq("id", id!).maybeSingle();
      if (error) throw error;
      return data as Listing | null;
    },
  });

export const useListingFiles = (listingId: string | undefined) =>
  useQuery({
    queryKey: ["mp", "files", listingId],
    enabled: !!listingId,
    queryFn: async () => {
      const { data, error } = await supabase.from("marketplace_listing_files").select("*").eq("listing_id", listingId!).order("created_at");
      if (error) throw error;
      const files = (data ?? []) as ListingFile[];
      const urls = await signedUrls(files.map((f) => f.path));
      return files.map((f) => ({ ...f, url: urls.get(f.path) ?? "" }));
    },
  });

export const useMyCompany = (userId: string | undefined) =>
  useQuery({
    queryKey: ["mp", "company", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("marketplace_companies").select("*").eq("user_id", userId!).maybeSingle();
      if (error) throw error;
      return data as Company | null;
    },
  });

export const useMyListings = (userId: string | undefined) =>
  useQuery({
    queryKey: ["mp", "mine", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("marketplace_listings").select("*").eq("user_id", userId!).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Listing[];
    },
  });
