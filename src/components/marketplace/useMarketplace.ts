import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BUCKET, safeSearch, type Company, type Listing, type ListingFile } from "@/lib/marketplace";

export type Filters = { type: string; material: string; alloy: string; state: string; pmin: string; pmax: string; qmin: string; q: string };

export const signedUrls = async (paths: string[]) => {
  if (!paths.length) return new Map<string, string>();
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
  return new Map((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path!, d.signedUrl]));
};

export type ListingFileLink = Pick<ListingFile, "id" | "listing_id" | "path" | "name" | "kind" | "created_at"> & { url: string };

/** Photos and documents of listings the caller may see, with short-lived links issued by the backend. */
export const listingFileLinks = async (listingIds: string[]): Promise<ListingFileLink[]> => {
  if (!listingIds.length) return [];
  const { data, error } = await supabase.functions.invoke("marketplace-files", { body: { listing_ids: listingIds.slice(0, 200) } });
  if (error) throw error;
  return (data?.files ?? []) as ListingFileLink[];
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
      const files = await listingFileLinks(ids).catch(() => [] as ListingFileLink[]);
      for (const fl of files) if (fl.kind === "photo" && fl.url && !thumbs.has(fl.listing_id)) thumbs.set(fl.listing_id, fl.url);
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
    queryFn: () => listingFileLinks([listingId!]),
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
