"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { budgetSpent, expensesFrom } from "@/lib/budget-spent";
import { cn, formatCurrency, getPeriodRange } from "@/lib/utils";
import { localNow } from "@/lib/payday";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { budgetSchema, type BudgetFormData } from "@/lib/validators/budget";
import { Budget, Category } from "@/types/domain";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { planRepair } from "@/lib/budget-repair";
import { HpRow } from "@/components/common/HpBar";
import { celebrateKoin } from "@/components/common/LiveMascot";
import { DialogBox, MascotBubble } from "@/components/common/MascotBubble";
import { PageHeader } from "@/components/common/PageHeader";
import { PillTabs } from "@/components/common/PillTabs";
import { PixelLabel } from "@/components/common/Panel";

const PERIODS = ["weekly", "monthly", "yearly"] as const;
type Period = (typeof PERIODS)[number];
/** Perisai pecah yang dipilih "Biarkan" (disimpan di HP); muncul lagi kalau kekurangannya berubah. */
const IGNORED_KEY = "koin-ignored-repairs";

interface BudgetsContentProps {
  locale: "id" | "en";
  userId: string;
  initialBudgets: Budget[];
  initialCategories: Category[];
}

export function BudgetsContent({ locale, userId, initialBudgets, initialCategories }: BudgetsContentProps) {
  const t = useTranslations("budgets");
  const ct = useTranslations("common");
  const et = useTranslations("errors");
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [chosenPeriod, setChosenPeriod] = useState<Period>("monthly");
  const [ignored, setIgnored] = useState<string[]>([]);
  useEffect(() => {
    try {
      setIgnored(JSON.parse(localStorage.getItem(IGNORED_KEY) || "[]"));
    } catch {
      setIgnored([]);
    }
  }, []);

  const { data: budgets = [] } = useQuery({
    queryKey: ["budgets", userId],
    queryFn: async () => {
      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase.from("budgets").select("*, category:categories(*)").eq("user_id", userId);
      const rows = (data || []) as Budget[];
      if (rows.length === 0) return rows;

      // "spent" tidak ada di database — dihitung dinamis dari transaksi expense
      // sejak awal tahun (atau awal pekan), lalu di-filter per rentang periode masing-masing budget.
      const now = localNow();
      const { data: txs } = await supabase
        .from("transactions")
        .select("category_id, amount, date, note")
        .eq("user_id", userId)
        .eq("type", "expense")
        .gte("date", expensesFrom(now));

      return rows.map((b) => {
        const spent = budgetSpent(b, txs || [], now);
        return { ...b, spent, remaining: Number(b.amount) - spent };
      });
    },
    initialData: initialBudgets,
    // initialBudgets dari server belum punya "spent" — anggap basi supaya langsung dihitung ulang
    initialDataUpdatedAt: 0,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories", userId],
    queryFn: async () => {
      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase.from("categories").select("*").eq("user_id", userId).eq("type", "expense");
      return (data || []) as Category[];
    },
    initialData: initialCategories,
  });

  const saveMutation = useMutation({
    mutationFn: async (form: BudgetFormData) => {
      const supabase = createBrowserSupabaseClient();
      // Kolom DATE menolak string kosong
      const data = { ...form, end_date: form.end_date || null };
      if (editingBudget) {
        const { error } = await supabase.from("budgets").update(data).eq("id", editingBudget.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("budgets").insert({ ...data, user_id: userId });
        if (error) throw error;
      }
    },
    onSuccess: (_, data) => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      queryClient.invalidateQueries({ queryKey: ["reminders"] });
      setChosenPeriod(data.period);
      setShowForm(false);
      setEditingBudget(null);
    },
    onError: () => toast.error(t("form.error")),
  });

  // Pindahkan sisa batas dari perisai lain ke perisai yang pecah. Satu upsert = satu perintah SQL,
  // jadi semua baris berubah bersamaan atau tidak sama sekali.
  const repairMutation = useMutation({
    mutationFn: async ({ rows }: { rows: Budget[]; name: string }) => {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.from("budgets").upsert(
        rows.map(({ id, user_id, category_id, amount, period, start_date, end_date, alert_threshold }) => ({
          id,
          user_id,
          category_id,
          amount,
          period,
          start_date,
          end_date,
          alert_threshold,
        }))
      );
      if (error) throw error;
    },
    onSuccess: (_, { name }) => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      queryClient.invalidateQueries({ queryKey: ["reminders"] });
      toast.success(t("shield.repaired", { name }));
      celebrateKoin();
    },
    onError: () => toast.error(t("shield.repairError")),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.from("budgets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      queryClient.invalidateQueries({ queryKey: ["reminders"] });
      setShowForm(false);
      setEditingBudget(null);
    },
    onError: () => toast.error(et("generic")),
  });

  const handleEdit = (budget: Budget) => {
    setEditingBudget(budget);
    setShowForm(true);
  };

  const handleNew = () => {
    setEditingBudget(null);
    setShowForm(true);
  };

  // Tab periode hanya muncul kalau memang ada perisai mingguan/tahunan
  const usedPeriods = PERIODS.filter((p) => budgets.some((b) => b.period === p));
  const currentPeriod: Period = usedPeriods.includes(chosenPeriod) ? chosenPeriod : usedPeriods[0] ?? "monthly";
  const money = (amount: number) => formatCurrency(amount, "IDR", locale);
  const nameOf = (b: Budget) => b.category?.name || ct("category");

  const shields = budgets
    .filter((b) => b.period === currentPeriod)
    .map((b) => {
      const amount = Number(b.amount);
      const left = amount - Number(b.spent || 0);
      return { budget: b, amount, left, percent: amount > 0 ? (left / amount) * 100 : 0, broken: left < 0 };
    })
    // Yang utuh dulu, yang pecah di bawah (tepat di atas tawaran perbaikan)
    .sort((a, b) => Number(a.broken) - Number(b.broken));
  const total = shields.reduce((sum, s) => sum + s.amount, 0);
  const totalLeft = shields.reduce((sum, s) => sum + s.left, 0);

  // Tawaran Koin untuk perisai pecah yang paling parah dan belum dibiarkan
  const periodStart = getPeriodRange(currentPeriod).start;
  const repairKey = (s: (typeof shields)[number]) => `${s.budget.id}:${periodStart}:${s.left}`;
  const target = shields.filter((s) => s.broken && !ignored.includes(repairKey(s))).sort((a, b) => a.left - b.left)[0];
  const plan = target ? planRepair(target.budget, shields.map((s) => s.budget)) : null;

  const ignore = () => {
    if (!target) return;
    const next = [...ignored, repairKey(target)].slice(-50);
    setIgnored(next);
    try {
      localStorage.setItem(IGNORED_KEY, JSON.stringify(next));
    } catch {
      // abaikan storage diblokir
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t("shield.title")} description={t("shield.subtitle")} />

      {shields.length === 0 ? (
        <MascotBubble
          mood="sleepy"
          lines={[t("shield.emptyTitle") + ".\n" + t("shield.emptyBody")]}
          className="mt-8 whitespace-pre-line lg:max-w-xl"
        />
      ) : (
        <div className="mt-4 grid gap-x-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
          <section className="flex flex-wrap items-baseline justify-between gap-x-3 bg-card px-3.5 py-3 shadow-frame lg:col-start-2 lg:row-start-1">
            <PixelLabel tone="green" className="whitespace-nowrap">{t("shield.total")}</PixelLabel>
            <span className={cn("whitespace-nowrap", total >= 1_000_000 && Math.abs(totalLeft) >= 1_000_000 ? "text-xl" : "text-2xl", totalLeft < 0 && "text-expense")}>
              {totalLeft < 0 && "−"}
              {money(Math.abs(totalLeft))} <span className="text-sm text-muted-foreground">/ {money(total)}</span>
            </span>
          </section>

          <div className="mt-5 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:mt-0">
            {usedPeriods.length > 1 && (
              <PillTabs
                className="mb-5"
                label={t("list.period")}
                value={currentPeriod}
                onChange={setChosenPeriod}
                options={usedPeriods.map((p) => ({ value: p, label: t(`list.${p}`) }))}
              />
            )}
            <ul className="flex flex-col gap-3.5" aria-label={t("shield.title")}>
              {shields.map((s) => (
                <li key={s.budget.id}>
                  <button
                    type="button"
                    onClick={() => handleEdit(s.budget)}
                    title={ct("edit")}
                    className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
                  >
                    <HpRow
                      name={nameOf(s.budget)}
                      value={s.broken ? t("shield.broken", { amount: money(-s.left) }) : `${money(s.left)} HP`}
                      percent={s.percent}
                      tone={s.broken ? "broken" : s.percent > 25 ? "green" : "yellow"}
                      barLabel={
                        s.broken
                          ? t("shield.brokenLabel", { name: nameOf(s.budget) })
                          : t("shield.left", { name: nameOf(s.budget), percent: Math.round(s.percent) })
                      }
                    />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {target && (
            <section className="mt-6 lg:col-start-2 lg:row-start-2" aria-live="polite">
              <DialogBox className="text-[21px] leading-[1.05]">
                {plan
                  ? t("shield.offer", {
                      amount: money(-target.left),
                      donor: plan.donors.map(nameOf).join(` ${t("shield.and")} `),
                      name: nameOf(target.budget),
                    })
                  : t("shield.noDonor", { name: nameOf(target.budget) })}
              </DialogBox>
              <div className="mt-4 flex gap-2.5">
                {plan ? (
                  <Button
                    className="flex-1"
                    disabled={repairMutation.isPending}
                    onClick={() => repairMutation.mutate({ rows: plan.rows, name: nameOf(target.budget) })}
                  >
                    {t("shield.repair")}
                  </Button>
                ) : (
                  <Button className="flex-1" onClick={() => handleEdit(target.budget)}>
                    {t("shield.raise")}
                  </Button>
                )}
                <Button variant="secondary" className="flex-1" onClick={ignore}>
                  {t("shield.ignore")}
                </Button>
              </div>
            </section>
          )}
        </div>
      )}

      <div className="mt-auto pt-8">
        <Button variant="yellow" size="lg" className="w-full lg:w-auto" onClick={handleNew}>
          {t("shield.new")}
        </Button>
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingBudget ? t("editTitle") : t("addTitle")}</DialogTitle>
            {editingBudget && (
              <DialogDescription>
                {t("shield.spent", {
                  spent: money(Number(editingBudget.spent || 0)),
                  amount: money(Number(editingBudget.amount)),
                  percent: Math.round((Number(editingBudget.spent || 0) / Math.max(1, Number(editingBudget.amount))) * 100),
                })}
              </DialogDescription>
            )}
          </DialogHeader>
          <BudgetForm
            key={editingBudget?.id ?? "new"}
            initialData={editingBudget}
            categories={categories}
            defaultPeriod={currentPeriod}
            onSubmit={(data) => saveMutation.mutate(data)}
          />
          <div className="flex gap-2.5 pb-1">
            {editingBudget && (
              <Button variant="destructive" className="flex-1" disabled={deleteMutation.isPending} onClick={() => deleteMutation.mutate(editingBudget.id)}>
                {ct("delete")}
              </Button>
            )}
            <Button type="submit" form="budget-form" className="flex-1" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? ct("saving") : ct("save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BudgetForm({
  onSubmit,
  initialData,
  categories,
  defaultPeriod,
}: {
  onSubmit: (data: BudgetFormData) => void;
  initialData: Budget | null;
  categories: Category[];
  defaultPeriod: "weekly" | "monthly" | "yearly";
}) {
  const t = useTranslations("budgets");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BudgetFormData>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      category_id: initialData?.category_id || (categories[0]?.id ?? ""),
      amount: initialData?.amount || 0,
      period: initialData?.period || defaultPeriod,
      // Dari awal periodenya, supaya yang sudah terpakai bulan/pekan/tahun ini ikut terhitung
      start_date: initialData?.start_date || getPeriodRange(defaultPeriod).start,
      end_date: initialData?.end_date || "",
      alert_threshold: initialData?.alert_threshold || 0.8,
    },
  });

  return (
    <form id="budget-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div>
        <Label>{t("form.categoryLabel")}</Label>
        <Select
          value={watch("category_id")}
          onValueChange={(value) => setValue("category_id", value)}
        >
          <SelectTrigger className="mt-1.5">
            <SelectValue placeholder={t("form.categoryLabel")} />
          </SelectTrigger>
          <SelectContent>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.category_id && <p className="mt-1 text-xs normal-case text-destructive">{errors.category_id.message}</p>}
      </div>

      <div>
        <Label>{t("form.amountLabel")}</Label>
        <Input
          {...register("amount", { valueAsNumber: true })}
          type="number"
          placeholder="0"
          className="mt-1.5"
          min="1"
        />
        {errors.amount && <p className="mt-1 text-xs normal-case text-destructive">{errors.amount.message}</p>}
      </div>

      <div>
        <Label>{t("form.periodLabel")}</Label>
        <Select
          value={watch("period")}
          onValueChange={(value: Period) => {
            setValue("period", value);
            if (!initialData) setValue("start_date", getPeriodRange(value).start);
          }}
        >
          <SelectTrigger className="mt-1.5">
            <SelectValue placeholder={t("form.periodLabel")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="weekly">{t("list.weekly")}</SelectItem>
            <SelectItem value="monthly">{t("list.monthly")}</SelectItem>
            <SelectItem value="yearly">{t("list.yearly")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label>{t("form.startDateLabel")}</Label>
        <Input
          {...register("start_date")}
          type="date"
          className="mt-1.5"
        />
        {errors.start_date && <p className="mt-1 text-xs normal-case text-destructive">{errors.start_date.message}</p>}
      </div>
    </form>
  );
}