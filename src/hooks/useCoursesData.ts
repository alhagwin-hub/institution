import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type DBCategory = {
  id: string;
  name: string;
  sort_order: number;
};

export type DBCourse = {
  id: string;
  title: string;
  category_id: string | null;
  duration: string | null;
  price: string | null;
  description: string | null;
  image_url: string | null;
  manual_payment_url: string | null;
  sort_order: number;
};

export const useCategories = () =>
  useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as DBCategory[];
    },
  });

export const useCourses = () =>
  useQuery({
    queryKey: ["courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as DBCourse[];
    },
  });

export const useSiteSettings = () =>
  useQuery({
    queryKey: ["site_settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("*");
      if (error) throw error;
      const map: Record<string, string> = {};
      (data || []).forEach((row: { key: string; value: string | null }) => {
        map[row.key] = row.value || "";
      });
      return map;
    },
  });

export type DBHomeSelectorItem = {
  id: string;
  course_id: string | null;
  custom_image_url: string | null;
  sort_order: number;
};

export const useHomeSelectorItems = () =>
  useQuery({
    queryKey: ["home_selector_items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("home_selector_items")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as DBHomeSelectorItem[];
    },
  });
