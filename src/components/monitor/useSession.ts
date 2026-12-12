import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const useSessionUser = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!user) return setIsAdmin(false);
    // Grants admin to accounts on the private administrator list, then reports the role.
    supabase.rpc("mp_claim_admin").then(({ data }) => setIsAdmin(!!data));
  }, [user]);
  return { user, isAdmin };
};

export const displayName = (u: User) =>
  (u.user_metadata?.full_name as string) || (u.user_metadata?.name as string) || u.email?.split("@")[0] || "Member";

export const signInWithGoogle = (path: unknown = "/industry-monitor") =>
  lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + (typeof path === "string" ? path : "/industry-monitor") });
