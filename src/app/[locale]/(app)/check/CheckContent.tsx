"use client";

import { useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { useRefreshData } from "@/hooks/use-refresh-data";
import { holdItem, settleHeldItem } from "@/app/[locale]/(app)/held/actions";
import { createTransaction } from "@/app/[locale]/(app)/transactions/actions";
import { dailyAllowance } from "@/lib/allowance";
import { MAX_HELD, type HeldItem } from "@/lib/held";
import { localNow, toDateStr } from "@/lib/payday";
import type { BudgetWithSpent } from "@/lib/queries/budgets";
import { parseQuickEntry, type QuickDraft } from "@/lib/quick-add";
import { checkSpending } from "@/lib/spending-check";
import { formatCurrency } from "@/lib/utils";
import type { Account, Category, Transaction } from "@/types/domain";
import { ChipSelect } from "@/components/common/ChipSelect";
import { CommandField } from "@/components/common/CommandField";
import { HpRow, hpTone } from "@/components/common/HpBar";
import { celebrateKoin } from "@/components/common/LiveMascot";
import { LogRow } from "@/components/common/LogRow";
import { MascotBubble } from "@/components/common/MascotBubble";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { Button } from "@/components/ui/button";

interface CheckContentProps {
  locale: "id" | "en";
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  budgets: BudgetWithSpent[];
  payday: number | null;
  /** Barang dari daftar tahan yang sedang dicek ulang. */
  heldItem: HeldItem | null;
  initialText: string;
  initialCategoryId: string;
  initialAccountId: string;
}

/** Cek Dulu: hitung dampak sebuah belanja ke jatah harian sebelum uangnya keluar. */
export function CheckContent({
  locale,
  transactions,
  accounts,
  categories,
  budgets,
  payday,
  heldItem,
  initialText,
  initialCategoryId,
  initialAccountId,
}: CheckContentProps) {
  const t = useTranslations("check");
  const router = useRouter();
  const refreshData = useRefreshData();
  const inputRef = useRef<HTMLInputElement>(null);
  const money = (amount: number) => formatCurrency(amount, "IDR", locale === "id" ? "id-ID" : "en-US");

  const expenseCategories = useMemo(() => categories.filter((c) => c.type === "expense"), [categories]);
  const parse = (value: string) => {
    const entry = parseQuickEntry(value, { accounts, categories, history: transactions, type: "expense" });
    return entry && entry.amount > 0 ? entry : null;
  };

  const [text, setText] = useState(initialText);
  const [saving, setSaving] = useState(false);
  // Yang sedang dihitung. Kosong lagi begitu teksnya diubah, supaya hasil & tombolnya tidak pernah basi.
  const [draft, setDraft] = useState<QuickDraft | null>(() => {
    const entry = parse(initialText);
    if (!entry) return null;
    return {
      ...entry,
      categoryId: expenseCategories.some((c) => c.id === initialCategoryId) ? initialCategoryId : entry.categoryId,
      accountId: accounts.some((a) => a.id === initialAccountId) ? initialAccountId : entry.accountId,
    };
  });

  const submit = () => {
    const entry = parse(text);
    setDraft(entry);
    if (entry) return inputRef.current?.blur();
    toast.error(t("needAmount"));
    inputRef.current?.focus();
  };

  const today = localNow();
  const current = dailyAllowance(transactions, payday, today);
  const result = draft ? checkSpending(transactions, payday, draft.amount, today) : null;
  const category = categories.find((c) => c.id === draft?.categoryId);
  const wallet = accounts.find((a) => a.id === draft?.accountId);

  // Kalau satu kategori punya beberapa budget (mis. mingguan & bulanan), pakai yang paling mepet
  const shieldLeft = budgets
    .filter((b) => b.category_id === draft?.categoryId)
    .map((b) => Number(b.amount) - b.spent)
    .sort((a, b) => a - b)[0];
  const shieldAfter = draft && shieldLeft !== undefined ? shieldLeft - draft.amount : undefined;
  const shieldBreaks = shieldAfter !== undefined && shieldAfter < 0;

  let warn = false;
  let line = t("koin.start");
  if (draft && result) {
    const { after, tomorrow, moneyLeft } = result;
    warn = after.broken || shieldBreaks;
    if (after.income === 0) line = t("koin.noIncome");
    else if (moneyLeft < 0) line = t("koin.empty", { amount: money(-moneyLeft) });
    else if (after.broken) line = tomorrow ? t("koin.tighter", { amount: money(tomorrow.after), days: tomorrow.days }) : t("koin.lastDay");
    else if (shieldBreaks) line = t("koin.shield", { name: category?.name ?? "" });
    else line = after.sisa === 0 ? t("koin.exact") : t("koin.fits", { amount: money(after.sisa) });
  }
  const lines = [line];
  if (draft && wallet && category) {
    lines.push(
      Number(wallet.balance) < draft.amount
        ? t("koin.walletShort", { wallet: wallet.name, amount: money(Number(wallet.balance)) })
        : t("koin.record", { category: category.name, wallet: wallet.name })
    );
  }

  const itemName = draft?.note || category?.name || "";
  // Masih barang yang sama walau harganya diubah; kalau teksnya sudah diganti barang lain, daftarnya tidak disentuh
  const heldId = heldItem && itemName.toLowerCase() === heldItem.name.toLowerCase() ? heldItem.id : undefined;

  const buy = async () => {
    if (!draft) return;
    if (!draft.accountId || !draft.categoryId) return toast.error(t("needPick"));
    setSaving(true);
    const saved = await createTransaction({
      type: "expense",
      amount: draft.amount,
      note: draft.note,
      account_id: draft.accountId,
      category_id: draft.categoryId,
      date: toDateStr(localNow()),
      is_recurring: false,
    });
    if (!saved.success) {
      setSaving(false);
      return toast.error(saved.error || t("error"));
    }
    toast.success(t("bought", { name: itemName, amount: money(draft.amount) }));
    // Belanjanya sudah tercatat; kalau daftarnya gagal diperbarui, barangnya hanya ditanyakan lagi
    if (heldId) await settleHeldItem(heldId, "bought").catch(() => undefined);
    celebrateKoin();
    router.push("/dashboard");
    refreshData();
  };

  const hold = async () => {
    if (!draft) return;
    setSaving(true);
    const result = await holdItem({ name: itemName || t("item"), amount: draft.amount, replaceId: heldId }).catch(() => ({ success: false, full: false }));
    if (!result.success) {
      setSaving(false);
      return toast.error(result.full ? t("heldFull", { max: MAX_HELD }) : t("error"));
    }
    toast.success(t("held", { amount: money(draft.amount) }));
    router.push("/dashboard");
    refreshData();
  };

  const hp = (label: string, state: { sisa: number; percent: number; broken: boolean }, barLabel: string, className: string) => (
    <HpRow
      className={className}
      name={label}
      value={state.broken ? t("broken", { amount: money(-state.sisa) }) : `${money(state.sisa)} HP`}
      percent={state.percent}
      tone={state.broken ? "broken" : hpTone(state.percent)}
      barLabel={state.broken ? t("barBroken") : barLabel}
    />
  );

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t("title")} description={t("description")} />

      <div className="mt-[18px] grid gap-x-10 lg:grid-cols-2">
        <div className="min-w-0">
          <form
            className="flex items-center gap-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <CommandField
              ref={inputRef}
              id="check-item"
              label={t("field")}
              value={text}
              placeholder={t("placeholder")}
              enterKeyHint="go"
              autoFocus={!initialText}
              onChange={(e) => {
                setText(e.target.value);
                setDraft(null);
              }}
            />
            <Button type="submit" className="shrink-0 px-3">
              {t("submit")}
            </Button>
          </form>

          {draft && (
            <div className="mt-3.5 flex flex-wrap gap-2">
              <ChipSelect
                options={expenseCategories}
                value={draft.categoryId}
                onChange={(categoryId) => setDraft({ ...draft, categoryId })}
                placeholder={t("pickCategory")}
              />
              <ChipSelect
                options={accounts}
                value={draft.accountId}
                onChange={(accountId) => setDraft({ ...draft, accountId })}
                placeholder={t("pickWallet")}
              />
            </div>
          )}

          <Panel
            hero
            tone="green"
            label={t("allowance")}
            right={t("day", { day: current.cycle.dayIndex, length: current.cycle.length })}
            className="mt-[22px]"
          >
            {hp(t("now"), current, t("barNow", { percent: Math.round(current.percent) }), "mt-3")}
            {result && hp(t("ifBuy"), result.after, t("barAfter", { percent: Math.round(result.after.percent) }), "mt-4")}
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-6 pt-6 lg:pt-0">
          {draft && result && (
            <section>
              <PixelLabel tone="sky">{t("impact")}</PixelLabel>
              <div className="mt-1.5 leading-tight">
                <LogRow
                  className="py-0"
                  name={t("tomorrow")}
                  value={
                    !result.tomorrow
                      ? t("newCycle")
                      : result.tomorrow.after === result.tomorrow.before
                        ? t("same", { amount: money(result.tomorrow.after) })
                        : `${money(result.tomorrow.before)} > ${money(result.tomorrow.after)}`
                  }
                  valueClassName={result.tomorrow && result.tomorrow.after < result.tomorrow.before ? "text-expense" : "text-income"}
                />
                {shieldLeft !== undefined && shieldAfter !== undefined && (
                  <LogRow
                    className="py-0"
                    name={t("shield", { name: category?.name ?? "" })}
                    value={shieldBreaks ? t("shieldBroken", { amount: money(-shieldAfter) }) : `${money(shieldLeft)} > ${money(shieldAfter)}`}
                    valueClassName={shieldBreaks ? "text-expense" : undefined}
                  />
                )}
                <LogRow
                  className="py-0"
                  name={payday ? t("leftPayday") : t("leftMonth")}
                  value={result.moneyLeft < 0 ? `−${money(-result.moneyLeft)}` : money(result.moneyLeft)}
                  valueClassName={result.moneyLeft < 0 ? "text-expense" : undefined}
                />
              </div>
            </section>
          )}

          <MascotBubble key={line} mood={warn ? "worried" : "happy"} lines={lines} className="whitespace-pre-line" />
        </div>
      </div>

      {/* Hijau = saran Koin: beli kalau muat, tahan kalau bikin jebol */}
      {draft && (
        <div className="mt-auto flex gap-2.5 pt-8 lg:max-w-md">
          <Button size="lg" variant={warn ? "secondary" : "default"} className="flex-1 px-3 text-[10px]" onClick={buy} disabled={saving}>
            {t("buy")}
          </Button>
          <Button size="lg" variant={warn ? "default" : "secondary"} className="flex-1 px-3 text-[10px]" onClick={hold} disabled={saving}>
            {t("hold")}
          </Button>
        </div>
      )}
    </div>
  );
}
