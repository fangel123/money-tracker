"use client";

import { useRefreshData } from "@/hooks/use-refresh-data";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { createTransaction, updateTransaction } from "./actions";
import { transactionSchema, type TransactionFormData } from "@/lib/validators/transaction";
import { Category, Account } from "@/types/domain";
import { CategorySticker } from "@/components/common/CategorySticker";
import { celebrateKoin } from "@/components/common/LiveMascot";
import { MascotBubble } from "@/components/common/MascotBubble";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { PillTabs } from "@/components/common/PillTabs";
import { PixelIcon } from "@/components/common/pixel";
import { useRouter } from "next/navigation";

interface TransactionFormContentProps {
  locale: "id" | "en";
  userId: string;
  initialType: "income" | "expense" | "transfer";
  categories: Category[];
  accounts: Account[];
  isEdit: boolean;
  transactionId?: string;
  initialData?: TransactionFormData & { date: string; category_id: string; account_id: string };
  /** Dari /transactions/new?recurring=1 — langsung aktifkan transaksi rutin. */
  initialRecurring?: boolean;
  /** Dari ?payday=1 — rutin bulanan mengikuti tanggal gajian. */
  initialFollowPayday?: boolean;
  /** Tanggal gajian pengguna (Pengaturan), untuk opsi "ikuti tanggal gajian". */
  payday?: number | null;
}

export function TransactionFormContent({
  locale,
  userId,
  initialType,
  categories,
  accounts,
  isEdit,
  transactionId,
  initialData,
  initialRecurring = false,
  initialFollowPayday = false,
  payday = null,
}: TransactionFormContentProps) {
  const router = useRouter();
  const refreshData = useRefreshData();
  const t = useTranslations("transactions");
  const ct = useTranslations("common");
  const [showRecurring, setShowRecurring] = useState(Boolean(initialRecurring || initialData?.is_recurring));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const filteredCategoriesInitial = categories.filter((c) => c.type === initialType);

  const defaultValues: TransactionFormData = {
    type: initialType,
    amount: 0,
    category_id: filteredCategoriesInitial[0]?.id || "",
    account_id: accounts[0]?.id || "",
    to_account_id: undefined,
    date: new Date().toISOString().split("T")[0],
    note: "",
    is_recurring: initialRecurring,
    recurring_rule: initialRecurring
      ? { frequency: "monthly", interval: 1, ...(initialFollowPayday && payday ? { follow_payday: true, day: payday } : {}) }
      : undefined,
  };

  if (initialData) {
    Object.assign(defaultValues, {
      ...initialData,
      amount: Number(initialData.amount),
      is_recurring: initialData.is_recurring || false,
    });
  }

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TransactionFormData>({
    resolver: zodResolver(transactionSchema),
    defaultValues,
  });

  const watchedType = watch("type");
  const filteredCategories = categories.filter((c) => c.type === watchedType);
  const watchedIsRecurring = watch("is_recurring");

  const onSubmit = async (data: TransactionFormData) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result =
        isEdit && transactionId
          ? await updateTransaction(transactionId, data)
          : await createTransaction(data);

      if (!result.success) {
        setSubmitError(result.error || t("form.error"));
        return;
      }

      celebrateKoin();
      router.push("/transactions");
      refreshData();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : t("form.error"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const today = new Date().toISOString().split("T")[0];
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = yesterdayDate.toISOString().split("T")[0];
  const watchedDate = watch("date");
  const watchedCategoryId = watch("category_id");
  const watchedAccountId = watch("account_id");

  const changeType = (type: "income" | "expense" | "transfer") => {
    setValue("type", type);
    // Kategori harus sesuai tipe: pilih kategori pertama dari tipe baru
    const first = categories.find((c) => c.type === type);
    // Transfer tidak punya kategori: kirim null (bukan "") supaya lolos validasi
    setValue("category_id", type === "transfer" ? null : first?.id || "");
    if (type !== "transfer") setValue("to_account_id", undefined);
  };

  const amountTone = watchedType === "income" ? "green" : watchedType === "transfer" ? "sky" : "pink";
  const errorText = "mt-1.5 text-sm normal-case text-destructive";

  return (
    <form
      onSubmit={handleSubmit(onSubmit, (formErrors) => {
        // Error di kolom yang sedang tersembunyi (mis. kategori saat Transfer) tetap harus terlihat
        const first = Object.values(formErrors)[0];
        setSubmitError((first && "message" in first && typeof first.message === "string" && first.message) || t("form.error"));
      })}
      className="flex flex-1 flex-col"
      noValidate
    >
      <PageHeader title={isEdit ? "Ubah catatan" : "Catat"} description={isEdit ? "Perbarui detail transaksi." : "Catat langsung setelah bayar biar nggak lupa."} />

      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {!isEdit && (
            <PillTabs
              stretch
              className="sm:max-w-md"
              label={t("form.typeLabel")}
              value={watchedType}
              onChange={changeType}
              options={[
                { value: "expense", label: t("form.typeExpense") },
                { value: "income", label: t("form.typeIncome") },
                { value: "transfer", label: t("form.typeTransfer") },
              ]}
            />
          )}

          <Panel
            hero
            tone={amountTone}
            label={
              <label htmlFor="amount" className="block">
                {t("form.amountLabel")}
              </label>
            }
          >
            <div className="terminal-field mt-2.5 flex h-16 items-center gap-2 px-3 text-4xl leading-none">
              <span aria-hidden="true" className={cn(watchedType === "income" ? "text-cartoon-lime" : watchedType === "transfer" ? "text-cartoon-sky" : "text-cartoon-pink")}>
                {watchedType === "income" ? "+" : watchedType === "transfer" ? ">" : "−"}
              </span>
              <input
                {...register("amount", { valueAsNumber: true })}
                id="amount"
                type="number"
                placeholder="0"
                className="h-full w-full min-w-0 border-0 bg-transparent p-0 text-cream outline-none placeholder:text-cream/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                disabled={isSubmitting}
                min="1"
                step="1"
                inputMode="numeric"
                aria-invalid={errors.amount ? "true" : "false"}
              />
            </div>
            {errors.amount && (
              <p className={errorText} role="alert">
                {errors.amount.message}
              </p>
            )}
          </Panel>

          {/* Kategori, atau dompet tujuan kalau transfer */}
          {watchedType === "transfer" ? (
            <section>
              <PixelLabel tone="sky">{t("form.toAccountLabel")}</PixelLabel>
              <AccountPicker
                accounts={accounts.filter((acc) => acc.id !== watchedAccountId)}
                value={watch("to_account_id") || ""}
                onChange={(id) => setValue("to_account_id", id)}
                locale={locale}
              />
              {errors.to_account_id && (
                <p className={errorText} role="alert">
                  {errors.to_account_id.message}
                </p>
              )}
            </section>
          ) : (
            <section>
              <PixelLabel tone="yellow">{t("form.categoryLabel")}</PixelLabel>
              {filteredCategories.length === 0 ? (
                <p className="mt-1.5 text-muted-foreground">&gt; Belum ada kategori untuk jenis ini</p>
              ) : (
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                  {filteredCategories.map((cat) => {
                    const selected = watchedCategoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setValue("category_id", cat.id)}
                        aria-pressed={selected}
                        className={cn(PICK, selected ? PICKED : "bg-segment hover:brightness-110")}
                      >
                        <CategorySticker category={cat} size="sm" />
                        <span className="min-w-0 truncate">{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              {errors.category_id && (
                <p className={errorText} role="alert">
                  {errors.category_id.message}
                </p>
              )}
            </section>
          )}

          <section>
            <PixelLabel tone="sky">{t("form.accountLabel")}</PixelLabel>
            <AccountPicker accounts={accounts} value={watchedAccountId} onChange={(id) => setValue("account_id", id)} locale={locale} />
            {errors.account_id && (
              <p className={errorText} role="alert">
                {errors.account_id.message}
              </p>
            )}
          </section>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <Label htmlFor="date">{t("form.dateLabel")}</Label>
              <PillTabs
                className="mt-2.5"
                label={t("form.dateLabel")}
                value={String(watchedDate).slice(0, 10)}
                onChange={(value) => setValue("date", value)}
                options={[
                  { value: today, label: "Hari ini" },
                  { value: yesterday, label: "Kemarin" },
                ]}
              />
              <Input {...register("date")} id="date" type="date" className="mt-2.5" disabled={isSubmitting} max={today} />
              {errors.date && (
                <p className={errorText} role="alert">
                  {errors.date.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="note">{t("form.noteLabel")}</Label>
              <Textarea
                {...register("note")}
                id="note"
                placeholder={t("form.notePlaceholder")}
                className="mt-2.5 min-h-[96px]"
                disabled={isSubmitting}
                maxLength={500}
              />
              {errors.note && (
                <p className={errorText} role="alert">
                  {errors.note.message}
                </p>
              )}
            </div>
          </div>

          <Panel>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p>{t("form.recurringLabel")}</p>
                <p className="text-sm normal-case text-muted-foreground">{t("form.recurringDescription")}</p>
              </div>
              <Switch
                checked={watchedIsRecurring}
                onCheckedChange={(checked) => {
                  setValue("is_recurring", checked);
                  setShowRecurring(checked);
                  // Tanpa ini recurring_rule kosong kalau frekuensi tidak diubah → cron tidak pernah membuatnya
                  if (checked && !watch("recurring_rule.frequency")) {
                    setValue("recurring_rule", { frequency: "monthly", interval: 1 });
                  }
                }}
                aria-label={t("form.recurringLabel")}
              />
            </div>

            {showRecurring && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>{t("form.recurringFrequency")}</Label>
                  <Select
                    value={watch("recurring_rule.frequency") || "monthly"}
                    onValueChange={(value) => setValue("recurring_rule.frequency", value as "daily" | "weekly" | "monthly" | "yearly")}
                  >
                    <SelectTrigger className="mt-1.5">
                      <SelectValue placeholder={t("form.recurringFrequencyPlaceholder")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">{t("form.frequencyDaily")}</SelectItem>
                      <SelectItem value="weekly">{t("form.frequencyWeekly")}</SelectItem>
                      <SelectItem value="monthly">{t("form.frequencyMonthly")}</SelectItem>
                      <SelectItem value="yearly">{t("form.frequencyYearly")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>{t("form.recurringEndDate")}</Label>
                  <Input type="date" {...register("recurring_rule.end_date")} min={today} className="mt-1.5" />
                </div>
                {(watch("recurring_rule.frequency") || "monthly") === "monthly" && (
                  <label className="flex cursor-pointer items-start gap-3 sm:col-span-2">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={Boolean(watch("recurring_rule.follow_payday"))}
                      onChange={(e) => {
                        const on = e.target.checked;
                        setValue("recurring_rule.follow_payday", on || undefined);
                        setValue("recurring_rule.day", on ? payday || Number(String(watch("date")).slice(8, 10)) : undefined);
                      }}
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                        watch("recurring_rule.follow_payday") ? "bg-primary text-ink" : "bg-segment"
                      )}
                    >
                      {watch("recurring_rule.follow_payday") && <PixelIcon name="check" className="w-3.5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block leading-tight">Ikuti tanggal gajian</span>
                      <span className="block text-xs normal-case text-muted-foreground">
                        Tiap bulan tanggal {watch("recurring_rule.day") || payday || Number(String(watch("date")).slice(8, 10))}; kalau Sabtu/Minggu maju ke
                        Jumat. Cocok untuk gaji. Transaksi ini sendiri tercatat di tanggal yang dipilih di atas, berikutnya dibuat otomatis.
                      </span>
                    </span>
                  </label>
                )}
              </div>
            )}
          </Panel>

          {submitError && (
            <p className="flex gap-2 normal-case text-destructive" role="alert">
              <span aria-hidden="true">!</span>
              {submitError}
            </p>
          )}

          <div className="flex gap-2.5">
            <Button type="button" variant="secondary" size="lg" onClick={() => router.back()} disabled={isSubmitting}>
              {ct("cancel")}
            </Button>
            <Button type="submit" size="lg" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? (isEdit ? t("form.updating") : t("form.submitting")) : ct("save")}
            </Button>
          </div>
        </div>

        <aside className="hidden lg:block">
          <MascotBubble
            mood="happy"
            lines={["Catat langsung setelah bayar biar nggak lupa.", "Kopi kecil-kecil lama-lama jadi bukit!", "Lebih cepat lagi: ketik di kolom perintah di BASE."]}
          />
        </aside>
      </div>
    </form>
  );
}

const PICK =
  "flex h-12 min-w-0 items-center gap-2.5 px-2 text-left leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const PICKED = "bg-cartoon-yellow text-ink";

function AccountPicker({
  accounts,
  value,
  onChange,
  locale,
}: {
  accounts: Account[];
  value: string;
  onChange: (id: string) => void;
  locale: string;
}) {
  if (accounts.length === 0) {
    return <p className="mt-1.5 text-muted-foreground">&gt; Belum ada dompet</p>;
  }
  return (
    <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
      {accounts.map((acc) => {
        const selected = value === acc.id;
        return (
          <button
            key={acc.id}
            type="button"
            onClick={() => onChange(acc.id)}
            aria-pressed={selected}
            className={cn(PICK, "h-14", selected ? PICKED : "bg-segment hover:brightness-110")}
          >
            <span className="min-w-0">
              <span className="block truncate">{acc.name}</span>
              <span className={cn("block truncate text-xs leading-tight", !selected && "text-muted-foreground")}>
                {formatCurrency(acc.balance, acc.currency, locale)}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
