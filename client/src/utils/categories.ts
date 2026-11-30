import { Clapperboard, HeartPulse, House, Plane, ShoppingBag, Tag, Utensils, Zap } from "lucide-react";
import type { Category } from "../types";

export const categoryMeta: Record<
  Category,
  { label: string; icon: typeof House; color: string; bg: string }
> = {
  Food: { label: "Food & dining", icon: Utensils, color: "#7667f8", bg: "#eeecff" },
  Home: { label: "Home & utilities", icon: House, color: "#3186ee", bg: "#e7f2ff" },
  Shopping: { label: "Shopping", icon: ShoppingBag, color: "#9c5de8", bg: "#f3eaff" },
  Transport: { label: "Transport", icon: Zap, color: "#21a6a1", bg: "#e2f7f4" },
  Travel: { label: "Travel", icon: Plane, color: "#b26a1f", bg: "#fdf0df" },
  Entertainment: { label: "Entertainment", icon: Clapperboard, color: "#b24e8d", bg: "#f9e7f3" },
  Health: { label: "Health", icon: HeartPulse, color: "#cd5d69", bg: "#fbeaec" },
  Other: { label: "Other", icon: Tag, color: "#68697a", bg: "#eeeef3" },
};

export const categories = Object.keys(categoryMeta) as Category[];
