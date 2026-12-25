import { ArrowLeftRight, Tag } from "lucide-react";
import { DynamicIcon } from "@/components/common/DynamicIcon";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/domain";

const SIZES = {
  sm: "h-8 w-8 [&_svg]:h-4 [&_svg]:w-4",
  md: "h-10 w-10 [&_svg]:h-5 [&_svg]:w-5",
} as const;

interface CategoryStickerProps {
  category?: Pick<Category, "icon" | "color"> | null;
  isTransfer?: boolean;
  size?: keyof typeof SIZES;
  className?: string;
}

/** Slot item: ikon kategori di atas kotak rata berwarna kategorinya. */
export function CategorySticker({ category, isTransfer, size = "md", className }: CategoryStickerProps) {
  const color = isTransfer ? "#5ad1ff" : category?.color || "#c9c3ef";
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center text-ink [&_svg]:stroke-[2.5]", SIZES[size], className)}
      style={{ background: `color-mix(in srgb, ${color} 75%, #ffffff)` }}
    >
      {isTransfer ? <ArrowLeftRight /> : category?.icon ? <DynamicIcon name={category.icon} /> : <Tag />}
    </span>
  );
}
