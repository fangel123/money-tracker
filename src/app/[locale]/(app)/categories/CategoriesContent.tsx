"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/common/EmptyState";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { categorySchema, type CategoryFormData } from "@/lib/validators/category";
import { Category } from "@/types/domain";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { DynamicIcon } from "@/components/common/DynamicIcon";
import { CategorySticker } from "@/components/common/CategorySticker";
import { PageHeader } from "@/components/common/PageHeader";
import { MascotBubble } from "@/components/common/MascotBubble";
import { Panel } from "@/components/common/Panel";
import { PillTabs } from "@/components/common/PillTabs";
import { toast } from "sonner";

interface CategoriesContentProps {
  locale: "id" | "en";
  userId: string;
  initialCategories: Category[];
}

const DEFAULT_ICONS = [
  "briefcase", "laptop", "trending-up", "gift", "plus-circle", 
  "utensils-crossed", "car", "shopping-bag", "gamepad-2", "heart-pulse", 
  "graduation-cap", "file-text", "more-horizontal", "home", "coffee", "music"
];

// Palet piksel; kotak ikonnya otomatis dilunakkan
const DEFAULT_COLORS = ["#ff6fa1", "#ff9f43", "#ffd23f", "#5ce07a", "#7ef0c8", "#5ad1ff", "#b49cff", "#c9c3ef"];

/** True on the lg breakpoint, where the editor sits beside the grid instead of in a dialog. */
function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isDesktop;
}

export function CategoriesContent({ locale, userId, initialCategories }: CategoriesContentProps) {
  const t = useTranslations("categories");
  const ct = useTranslations("common");
  const queryClient = useQueryClient();
  const isDesktop = useIsDesktop();
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [activeTab, setActiveTab] = useState<"expense" | "income">("expense");

  const { data: categories = [] } = useQuery({
    queryKey: ["categories", userId],
    queryFn: async () => {
      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase.from("categories").select("*").eq("user_id", userId).eq("is_active", true).order("sort_order");
      return (data || []) as Category[];
    },
    initialData: initialCategories,
  });

  // Jumlah transaksi per kategori (ditampilkan di tiap kartu)
  const { data: txCounts = {} } = useQuery({
    queryKey: ["transactions", userId, "category-counts"],
    queryFn: async () => {
      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase.from("transactions").select("category_id").eq("user_id", userId);
      const counts: Record<string, number> = {};
      for (const row of data || []) {
        if (row.category_id) counts[row.category_id] = (counts[row.category_id] || 0) + 1;
      }
      return counts;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: CategoryFormData) => {
      const supabase = createBrowserSupabaseClient();
      if (editingCategory) {
        const { error } = await supabase.from("categories").update(data).eq("id", editingCategory.id);
        if (error) throw error;
        return { ...editingCategory, ...data } as Category;
      }
      const { data: created, error } = await supabase.from("categories").insert({ ...data, user_id: userId }).select().single();
      if (error) throw error;
      return created as Category;
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setShowForm(false);
      // Di desktop editor tetap terbuka dengan kategori yang baru disimpan
      setEditingCategory(isDesktop ? saved : null);
      if (saved?.type) setActiveTab(saved.type);
    },
    onError: () => toast.error("Gagal menyimpan kategori"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.from("categories").update({ is_active: false }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      if (editingCategory?.id === id) setEditingCategory(null);
      setShowForm(false);
    },
    onError: () => toast.error("Gagal menghapus kategori"),
  });

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setShowForm(true);
  };

  const handleNew = () => {
    setEditingCategory(null);
    setShowForm(true);
  };

  const filteredCategories = categories.filter((c) => c.type === activeTab);

  const form = (formId: string) => (
    <>
      <CategoryForm
        key={editingCategory?.id ?? `new-${activeTab}`}
        formId={formId}
        initialData={editingCategory}
        count={editingCategory ? txCounts[editingCategory.id] || 0 : undefined}
        onSubmit={(data) => saveMutation.mutate(data)}
        defaultType={activeTab}
      />
      <div className="mt-5 flex gap-2.5 pb-1">
        {editingCategory && !editingCategory.is_default && (
          <Button
            type="button"
            variant="destructive"
            className="flex-1"
            onClick={() => deleteMutation.mutate(editingCategory.id)}
            disabled={deleteMutation.isPending}
          >
            {ct("delete")}
          </Button>
        )}
        <Button type="submit" form={formId} className="flex-1" disabled={saveMutation.isPending}>
          {saveMutation.isPending ? ct("saving") : ct("save")}
        </Button>
      </div>
    </>
  );
  const formTitle = editingCategory ? t("editTitle") : t("addTitle");

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="Kategori" description={t("header.description")} />

      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <MascotBubble
            mood="happy"
            className="lg:max-w-xl"
            lines={[
              "Kategori yang rapi bikin aku makin jago menebak waktu kamu catat cepat.",
              "Kategori yang jarang dipakai boleh dihapus. Transaksi lamanya tetap aman.",
            ]}
          />
          <PillTabs
            label={t("form.typeLabel")}
            value={activeTab}
            onChange={setActiveTab}
            options={(["expense", "income"] as const).map((tab) => ({
              value: tab,
              label: `${t(`tabs.${tab}`)} ${categories.filter((c) => c.type === tab).length}`,
            }))}
          />
          {filteredCategories.length === 0 ? (
            <EmptyState
              titleKey="categories.empty.title"
              descriptionKey="categories.empty.description"
              actionKey="categories.empty.action"
              onAction={handleNew}
            />
          ) : (
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {filteredCategories.map((category) => {
                const selected = isDesktop && editingCategory?.id === category.id;
                return (
                  <li key={category.id}>
                    <button
                      type="button"
                      onClick={() => handleEdit(category)}
                      aria-pressed={selected}
                      aria-label={`${ct("edit")} ${category.name}`}
                      className={cn(
                        "flex w-full items-center gap-3 p-1.5 text-left leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected ? "bg-cartoon-yellow text-ink" : "bg-segment hover:brightness-110"
                      )}
                    >
                      <CategorySticker category={category} />
                      <span className="min-w-0 flex-1 truncate">{category.name}</span>
                      <span className={cn("shrink-0 pr-1.5 text-sm", !selected && "text-muted-foreground")}>{txCounts[category.id] || 0}×</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {isDesktop && (
          <aside className="sticky top-8">
            <Panel hero tone="yellow" label={formTitle}>
              <div className="mt-4">{form("category-panel-form")}</div>
            </Panel>
          </aside>
        )}
      </div>

      <div className="mt-auto pt-8">
        <Button variant="yellow" size="lg" className="w-full lg:w-auto" onClick={handleNew}>
          + Kategori baru
        </Button>
      </div>

      <Dialog open={showForm && !isDesktop} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{formTitle}</DialogTitle>
          </DialogHeader>
          <div>{form("category-form")}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoryForm({
  formId,
  onSubmit,
  initialData,
  defaultType,
  count,
}: {
  formId: string;
  onSubmit: (data: CategoryFormData) => void;
  initialData: Category | null;
  defaultType: "expense" | "income";
  count?: number;
}) {
  const t = useTranslations("categories");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: initialData?.name || "",
      type: initialData?.type || defaultType,
      icon: initialData?.icon || DEFAULT_ICONS[0],
      color: initialData?.color || DEFAULT_COLORS[0],
      parent_id: initialData?.parent_id || null,
    },
  });

  const selectedIcon = watch("icon");
  const selectedColor = watch("color");
  const name = watch("name");
  const type = watch("type");

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Preview */}
      <div className="flex items-center gap-3.5">
        <CategorySticker category={{ icon: selectedIcon ?? null, color: selectedColor ?? null }} className="h-14 w-14 [&_svg]:h-7 [&_svg]:w-7" />
        <div className="min-w-0">
          <p className="truncate text-lg">{name || t("form.namePlaceholder")}</p>
          <p className="text-sm text-muted-foreground">
            {t(`tabs.${type}`)}
            {count !== undefined && ` · ${count} transaksi`}
          </p>
        </div>
      </div>

      <div>
        <Label>{t("form.nameLabel")}</Label>
        <Input {...register("name")} placeholder={t("form.namePlaceholder")} className="mt-1.5" />
        {errors.name && <p className="mt-1 text-xs normal-case text-destructive">{errors.name.message}</p>}
      </div>

      <div>
        <Label>{t("form.typeLabel")}</Label>
        <Select value={type} onValueChange={(value) => setValue("type", value as "income" | "expense")}>
          <SelectTrigger className="mt-1.5">
            <SelectValue placeholder={t("form.typeLabel")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="expense">{t("tabs.expense")}</SelectItem>
            <SelectItem value="income">{t("tabs.income")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label>{t("form.iconLabel")}</Label>
        <div className="mt-2 grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-6">
          {DEFAULT_ICONS.map((icon) => {
            const active = selectedIcon === icon;
            return (
              <button
                key={icon}
                type="button"
                onClick={() => setValue("icon", icon)}
                aria-pressed={active}
                aria-label={`Ikon ${icon}`}
                className={cn(
                  "flex h-11 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "bg-cartoon-yellow text-ink" : "bg-segment hover:brightness-110"
                )}
              >
                <DynamicIcon name={icon} className="h-5 w-5 stroke-[2.5]" />
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <Label>{t("form.colorLabel")}</Label>
        <div className="mt-2 grid grid-cols-8 gap-2">
          {DEFAULT_COLORS.map((color) => {
            const active = selectedColor?.toLowerCase() === color;
            return (
              <button
                key={color}
                type="button"
                onClick={() => setValue("color", color)}
                aria-pressed={active}
                aria-label={`Warna ${color}`}
                className={cn(
                  "h-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active && "shadow-[inset_0_0_0_3px_#0b0c1f,inset_0_0_0_6px_#fff6d6]"
                )}
                style={{ backgroundColor: color }}
              />
            );
          })}
        </div>
      </div>
    </form>
  );
}
