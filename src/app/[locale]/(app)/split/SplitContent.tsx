"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { useRefreshData } from "@/hooks/use-refresh-data";
import { localNow, toDateStr } from "@/lib/payday";
import { parseAmountToken, parseQuickEntry } from "@/lib/quick-add";
import { MAX_FRIENDS, MAX_PERSON_NAME, splitEqually } from "@/lib/split";
import { cn, formatCurrency } from "@/lib/utils";
import { splitSchema } from "@/lib/validators/split";
import type { Account, Category, Transaction } from "@/types/domain";
import { ChipSelect, chipClass } from "@/components/common/ChipSelect";
import { CommandField } from "@/components/common/CommandField";
import { celebrateKoin } from "@/components/common/LiveMascot";
import { MascotBubble } from "@/components/common/MascotBubble";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { PillTabs } from "@/components/common/PillTabs";
import { PixelIcon } from "@/components/common/pixel";
import { Button } from "@/components/ui/button";
import { createSplit } from "./actions";

interface SplitContentProps {
  locale: "id" | "en";
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
}

interface Friend {
  name: string;
  /** Teks bagian di mode "atur sendiri", mis. "50rb". */
  share: string;
}

/** Patungan: bayar dulu semuanya, bagian teman jadi piutang di halaman Utang. */
export function SplitContent({ locale, transactions, accounts, categories }: SplitContentProps) {
  const t = useTranslations("split");
  const tc = useTranslations("check");
  const router = useRouter();
  const refreshData = useRefreshData();
  const money = (amount: number) => formatCurrency(amount, "IDR", locale === "id" ? "id-ID" : "en-US");

  const [text, setText] = useState("");
  const [picked, setPicked] = useState<{ categoryId?: string; accountId?: string }>({});
  const [friends, setFriends] = useState<Friend[]>([]);
  const [newName, setNewName] = useState<string | null>(null);
  const [mode, setMode] = useState<"equal" | "custom">("equal");
  const [saving, setSaving] = useState(false);

  const expenseCategories = useMemo(() => categories.filter((c) => c.type === "expense"), [categories]);
  const parsed = useMemo(
    () => parseQuickEntry(text, { accounts, categories, history: transactions, type: "expense" }),
    [text, accounts, categories, transactions]
  );
  const draft = parsed ? { ...parsed, ...picked } : null;
  const total = draft?.amount ?? 0;
  const category = categories.find((c) => c.id === draft?.categoryId);
  const wallet = accounts.find((a) => a.id === draft?.accountId);

  const equal = splitEqually(total, friends.length);
  const shares = friends.map((f) => (mode === "equal" ? equal.each : (parseAmountToken(f.share.trim()) ?? 0)));
  const owed = shares.reduce((sum, s) => sum + s, 0);
  const mine = total - owed;

  const changeMode = (next: typeof mode) => {
    // Mulai dari bagi rata, tinggal diubah yang berbeda
    if (next === "custom" && mode === "equal") setFriends(friends.map((f) => ({ ...f, share: equal.each ? formatCurrency(equal.each) : "" })));
    setMode(next);
  };

  const addFriend = () => {
    const name = (newName ?? "").trim();
    setNewName(null);
    if (!name) return;
    if (friends.some((f) => f.name.toLowerCase() === name.toLowerCase())) toast.error(t("duplicate", { name }));
    else setFriends([...friends, { name, share: "" }]);
  };

  const submit = async () => {
    if (newName?.trim()) {
      // Di iPhone kolom nama belum tentu lepas fokus: masukkan namanya dan perlihatkan pembagian barunya dulu
      return addFriend();
    }
    if (!draft || !total) return toast.error(t("needAmount"));
    if (friends.length === 0) return toast.error(t("needFriend"));
    if (mine < 0) return toast.error(t("tooMuch", { amount: money(-mine) }));
    const empty = friends.find((_, i) => shares[i] <= 0);
    if (empty) return toast.error(t("needShare", { name: empty.name }));

    const data = splitSchema.safeParse({
      event: draft.note || category?.name || "",
      total,
      account_id: draft.accountId ?? "",
      category_id: draft.categoryId ?? "",
      date: toDateStr(localNow()),
      shares: friends.map((f, i) => ({ name: f.name, amount: shares[i] })),
    });
    if (!data.success) return toast.error(data.error.errors[0].message);

    setSaving(true);
    const result = await createSplit(data.data);
    if (!result.success) {
      setSaving(false);
      return toast.error(result.error || tc("error"));
    }
    celebrateKoin();
    router.push("/debts?split=1");
    refreshData();
  };

  const ready = total > 0 && friends.length > 0;
  const line = !total
    ? t("koin.start")
    : friends.length === 0
      ? t("koin.who")
      : mine < 0
        ? t("koin.tooMuch", { amount: money(-mine) })
        : t("koin.ready", { total: money(total), wallet: wallet?.name ?? "?", owed: money(owed) });

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t("title")} description={t("description")} />

      <div className="mt-[18px] grid gap-x-10 lg:grid-cols-2">
        <div className="min-w-0">
          <CommandField
            id="split-item"
            label={t("field")}
            value={text}
            placeholder={t("placeholder")}
            onChange={(e) => {
              setText(e.target.value);
              setPicked({});
            }}
          />
          {draft && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <ChipSelect
                options={expenseCategories}
                value={draft.categoryId}
                onChange={(categoryId) => setPicked((p) => ({ ...p, categoryId }))}
                placeholder={tc("pickCategory")}
              />
              <ChipSelect
                options={accounts}
                value={draft.accountId}
                onChange={(accountId) => setPicked((p) => ({ ...p, accountId }))}
                placeholder={tc("pickWallet")}
              />
            </div>
          )}

          <section className="mt-[22px]">
            <PixelLabel tone="sky">{t("who")}</PixelLabel>
            <ul className="mt-2 flex flex-wrap gap-2">
              <li className="inline-flex h-9 items-center bg-cartoon-lime px-2.5 text-sm leading-none text-ink">{t("me")}</li>
              {friends.map((f) => (
                <li key={f.name}>
                  <button
                    type="button"
                    onClick={() => setFriends(friends.filter((x) => x.name !== f.name))}
                    className={chipClass}
                    aria-label={t("remove", { name: f.name })}
                  >
                    {f.name} <PixelIcon name="close" className="text-muted-foreground" />
                  </button>
                </li>
              ))}
              {friends.length < MAX_FRIENDS && (
                <li>
                  {newName === null ? (
                    <button
                      type="button"
                      onClick={() => setNewName("")}
                      className="inline-flex h-9 items-center bg-ink px-2.5 text-sm leading-none text-cartoon-sky shadow-field"
                    >
                      + {t("addName")}
                    </button>
                  ) : (
                    <input
                      autoFocus
                      value={newName}
                      maxLength={MAX_PERSON_NAME}
                      onChange={(e) => setNewName(e.target.value)}
                      onBlur={addFriend}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setNewName(null);
                        if (e.key !== "Enter") return;
                        e.preventDefault();
                        // Langsung siap untuk nama berikutnya
                        if (newName.trim()) {
                          addFriend();
                          setNewName("");
                        }
                      }}
                      placeholder={t("namePlaceholder")}
                      aria-label={t("namePlaceholder")}
                      enterKeyHint="done"
                      autoComplete="off"
                      className="terminal-field h-9 w-32 px-2.5 text-sm"
                    />
                  )}
                </li>
              )}
            </ul>
          </section>

          <PillTabs
            className="mt-[22px]"
            label={t("how")}
            value={mode}
            onChange={changeMode}
            options={[
              { value: "equal", label: t("equal") },
              { value: "custom", label: t("custom") },
            ]}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-[26px] pt-[22px] lg:pt-0">
          {ready && (
            <Panel tone="yellow" label={t("dividedBy", { count: friends.length + 1 })} right={money(total)} className="py-3">
              <ul className={cn("mt-1.5 leading-tight", mode === "custom" && "space-y-1.5")}>
                <ShareRow name={t("me")}>
                  <span className={cn(mine < 0 && "text-expense")}>{mine < 0 ? `−${money(-mine)}` : money(mine)}</span>
                </ShareRow>
                {friends.map((f, i) => (
                  <ShareRow key={f.name} name={f.name}>
                    {mode === "equal" ? (
                      <span className="text-income">{money(shares[i])}</span>
                    ) : (
                      <input
                        value={f.share}
                        onChange={(e) => setFriends(friends.map((x) => (x.name === f.name ? { ...x, share: e.target.value } : x)))}
                        placeholder="25rb"
                        aria-label={t("shareOf", { name: f.name })}
                        autoComplete="off"
                        className="terminal-field h-9 w-28 px-2.5 text-right"
                      />
                    )}
                  </ShareRow>
                ))}
              </ul>
            </Panel>
          )}

          <MascotBubble key={line} mood={mine < 0 ? "worried" : "happy"} lines={[line]} />
        </div>
      </div>

      <div className="mt-auto pt-8">
        <Button size="lg" className="w-full lg:w-auto" onClick={submit} disabled={saving}>
          {saving ? t("saving") : t("save")}
        </Button>
      </div>
    </div>
  );
}

function ShareRow({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="min-w-0 truncate">&gt; {name}</span>
      <span className="shrink-0">{children}</span>
    </li>
  );
}
