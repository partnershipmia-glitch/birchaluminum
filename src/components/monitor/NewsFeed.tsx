import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import Comments from "./Comments";
import { timeAgo } from "./useMonitorData";

export const CATEGORIES = ["All", "Aluminum", "Scrap & Recycling", "Rare Earths", "Automotive", "Technology", "Regulation", "M&A"];

type Article = { id: string; title: string; summary: string | null; category: string | null; source_name: string; url: string; published_at: string };

// Keep source summaries as short teasers; do not pad short items or copy full articles.
const teaser = (summary: string) => {
  const words = summary.trim().split(/\s+/);
  return words.length > 90 ? `${words.slice(0, 90).join(" ")}…` : summary.trim();
};

const buyerNextStep = (category: string | null) => {
  if (category === "Aluminum" || category === "Automotive") {
    return { to: "/#products", label: "Review planned 356/380 ingots and sows" };
  }
  if (category === "Scrap & Recycling" || category === "Technology" || category === "Regulation") {
    return { to: "/aluminum-coa-traceability", label: "Prepare COA and traceability requirements" };
  }
  return null;
};

const NewsFeed = ({ category }: { category: string }) => {
  const [open, setOpen] = useState<string | null>(null);
  const { data = [], isLoading, isError } = useQuery({
    queryKey: ["news", category],
    queryFn: async () => {
      let q = supabase.from("news_articles").select("id,title,summary,category,source_name,url,published_at").order("published_at", { ascending: false }).limit(60);
      if (category !== "All") q = q.eq("category", category);
      const { data, error } = await q;
      if (error) throw error;
      return data as Article[];
    },
    refetchInterval: 5 * 60000,
  });

  return (
    <section className="min-w-0 break-words border border-border bg-background">
      <div className="flex items-center justify-between border-b border-border p-4">
        <h2 className="text-sm font-bold uppercase tracking-wider">Industry News</h2>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Source publication dates below</span>
      </div>
      {isLoading && <p className="p-4 text-sm text-muted-foreground">Loading…</p>}
      {isError && <p role="status" className="p-4 text-sm text-muted-foreground">News refresh unavailable. Any retained items may be out of date; check the linked source before making purchasing decisions.</p>}
      {!isLoading && !isError && !data.length && <p className="p-4 text-sm text-muted-foreground">No articles in this category yet.</p>}
      <ul>
        {data.map((a) => {
          const nextStep = buyerNextStep(a.category);
          const published = new Date(a.published_at);
          const validDate = Number.isFinite(published.getTime());
          return (
          <li key={a.id} className="border-b border-border p-4">
            <div className="mb-1 flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
              {a.category && <span className="bg-brand px-1.5 py-0.5 text-primary">{a.category}</span>}
              <span>{a.source_name}</span>
              {validDate ? (
                <time dateTime={published.toISOString()} title={published.toUTCString()} className="text-muted-foreground">
                  · {published.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })} (UTC) · {timeAgo(a.published_at)}
                </time>
              ) : <span className="text-muted-foreground">Publication date unavailable</span>}
            </div>
            <a href={a.url} target="_blank" rel="noopener noreferrer" className="block font-bold leading-snug hover:underline">{a.title} ↗</a>
            {a.summary && <p className="mt-1 text-sm text-muted-foreground"><span className="text-[10px] font-bold uppercase">AI summary · </span>{teaser(a.summary)}</p>}
            {nextStep && <Link to={nextStep.to} className="mt-3 block text-sm font-bold underline underline-offset-4">{nextStep.label}</Link>}
            <button aria-expanded={open === a.id} aria-controls={`discussion-${a.id}`} onClick={() => setOpen(open === a.id ? null : a.id)} className="mt-3 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground">
              {open === a.id ? "Hide discussion" : "Discuss"}
            </button>
            <div id={`discussion-${a.id}`} hidden={open !== a.id}>
              {open === a.id && <Comments articleId={a.id} />}
            </div>
          </li>
          );
        })}
      </ul>
    </section>
  );
};

export default NewsFeed;
