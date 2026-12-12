import { supabase } from "@/integrations/supabase/client";
import { ALLOWED_TYPES, BUCKET, MAX_FILE_BYTES, safeFileName } from "@/lib/marketplace";

export const checkFiles = (files: File[]): string | null => {
  for (const f of files) {
    if (!ALLOWED_TYPES.includes(f.type)) return `${f.name}: only JPG, PNG, WebP images and PDF files are accepted.`;
    if (f.size > MAX_FILE_BYTES) return `${f.name}: files must be 10 MB or smaller.`;
  }
  return null;
};

/** Uploads into the signed-in user's own folder and returns the stored paths. */
export const uploadFiles = async (userId: string, folder: string, files: File[]) => {
  const out: { path: string; name: string; kind: "photo" | "document" }[] = [];
  for (const f of files) {
    const path = `${userId}/${folder}/${crypto.randomUUID()}-${safeFileName(f.name)}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, f, { contentType: f.type });
    if (error) throw new Error(`${f.name} could not be uploaded.`);
    out.push({ path, name: f.name.slice(0, 200), kind: f.type === "application/pdf" ? "document" : "photo" });
  }
  return out;
};
