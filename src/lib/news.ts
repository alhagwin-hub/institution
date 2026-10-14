import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  HeartHandshake, GraduationCap, Handshake, Megaphone, Trophy, Newspaper, Users, Star,
  Award, Calendar, Globe, Lightbulb, BookOpen, Heart, Gift, Leaf, type LucideIcon,
} from "lucide-react";

export const newsIcons: Record<string, LucideIcon> = {
  HeartHandshake, GraduationCap, Handshake, Megaphone, Trophy, Newspaper, Users, Star,
  Award, Calendar, Globe, Lightbulb, BookOpen, Heart, Gift, Leaf,
};
export const iconFor = (name: string) => newsIcons[name] ?? Newspaper;

export type NewsCategory = { id: string; title: string; description: string; icon: string; sort_order: number };
export type NewsPost = {
  id: string; category: string; title: string; body: string; image_url: string | null;
  event_date: string | null; is_published: boolean; created_at: string;
};
export type NewsSettings = { hero_title: string; hero_subtitle: string; section_title: string };

export const useNewsCategories = () =>
  useQuery({
    queryKey: ["news_categories"],
    queryFn: async () =>
      ((await supabase.from("news_categories").select("*").order("sort_order")).data ?? []) as NewsCategory[],
  });

export const useNewsSettings = () =>
  useQuery({
    queryKey: ["news_page_settings"],
    queryFn: async () =>
      ((await supabase.from("news_page_settings").select("*").eq("id", 1).maybeSingle()).data ?? {
        hero_title: "الأخبار", hero_subtitle: "", section_title: "المسؤولية المجتمعية",
      }) as NewsSettings,
  });

/** all=true returns hidden posts too (only marketing/admin can read them). */
export const useNewsPosts = (all = false) =>
  useQuery({
    queryKey: ["news_posts", all],
    queryFn: async () => {
      let q = supabase.from("news_posts").select("*").order("event_date", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false });
      if (!all) q = q.eq("is_published", true);
      return ((await q).data ?? []) as NewsPost[];
    },
  });
