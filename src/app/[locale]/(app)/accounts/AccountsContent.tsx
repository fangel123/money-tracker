"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cn, formatCurrency, formatDate, ACCOUNT_TYPES } from "@/lib/utils";
import { localNow } from "@/lib/payday";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { HpRow, hpTone } from "@/components/common/HpBar";
import { LogRow } from "@/components/common/LogRow";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { RowMenu } from "@/components/common/RowMenu";
import { Link } from "@/i18n/navigation";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { accountSchema, type AccountFormData } from "@/lib/validators/account";
import { Account, Transaction } from "@/types/domain";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { toast } from "sonner";
import { MascotBubble } from "@/components/common/MascotBubble";

interface AccountsContentProps {
  locale: "id" | "en";
  userId: string;
  initialAccounts: Account[];
}

export function AccountsContent({ locale, userId, initialAccounts }: AccountsContentProps) {
  const t = useTranslations("accounts");
  const ct = useTranslations("common");
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts", userId],
    queryFn: async () => {
      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase.from("accounts").select("*").eq("user_id", userId).eq("is_active", true).order("sort_order");
      return (data || []) as Account[];
    },
    initialData: initialAccounts,
  });

  // Transaksi terbaru: aktivitas terakhir per akun + daftar transfer terakhir
  const { data: recent = [] } = useQuery({
    queryKey: ["transactions", userId, "recent-for-accounts"],
    queryFn: async () => {
      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase
        .from("transactions")
        .select("id, type, amount, date, note, account_id, to_account_id")
        .eq("user_id", userId)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100);
      return (data || []) as Pick<Transaction, "id" | "type" | "amount" | "date" | "note" | "account_id" | "to_account_id">[];
    },
  });

  const monthStart = (() => {
    const d = localNow();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
  })();
  const { data: monthTotals } = useQuery({
    queryKey: ["transactions", userId, "month-totals", monthStart],
    queryFn: async () => {
      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase.from("transactions").select("type, amount").eq("user_id", userId).gte("date", monthStart);
      const totals = { income: 0, incomeCount: 0, expense: 0, expenseCount: 0 };
      for (const tx of data || []) {
        if (tx.type === "income") {
          totals.income += Number(tx.amount);
          totals.incomeCount++;
        }
        if (tx.type === "expense") {
          totals.expense += Number(tx.amount);
          totals.expenseCount++;
        }
      }
      return totals;
    },
  });

  const accountName = (id: string | null) => accounts.find((a) => a.id === id)?.name ?? "Dompet";
  const transfers = recent.filter((tx) => tx.type === "transfer").slice(0, 5);
  const lastActivity = (accountId: string) => recent.find((tx) => tx.account_id === accountId || tx.to_account_id === accountId);

  const saveMutation = useMutation({
    mutationFn: async (data: AccountFormData) => {
      const supabase = createBrowserSupabaseClient();
      if (editingAccount) {
        const { error } = await supabase.from("accounts").update(data).eq("id", editingAccount.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("accounts").insert({ ...data, user_id: userId });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      setShowForm(false);
      setEditingAccount(null);
    },
    onError: () => toast.error("Gagal menyimpan dompet"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.from("accounts").update({ is_active: false }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
    onError: () => toast.error("Gagal menghapus dompet"),
  });

  const handleEdit = (account: Account) => {
    setEditingAccount(account);
    setShowForm(true);
  };

  const totalBalance = accounts.reduce((sum, account) => {
    // Kurangi saldo kartu kredit dari total kekayaan
    if (account.type === "credit_card") {
      return sum - Number(account.balance);
    }
    return sum + Number(account.balance);
  }, 0);

  // Panjang bar = saldo dibanding dompet terisi paling banyak (kartu kredit dihitung sebagai utang, tanpa bar)
  const wallets = accounts.filter((a) => a.type !== "credit_card").sort((x, y) => Number(y.balance) - Number(x.balance));
  const cards = accounts.filter((a) => a.type === "credit_card");
  const maxBalance = Math.max(1, ...wallets.map((a) => Number(a.balance)));
  const richest = wallets[0];
  const lowest = wallets.length > 1 ? wallets[wallets.length - 1] : undefined;
  const lowIsTight = lowest && Number(lowest.balance) < maxBalance * 0.1;
  const money = (amount: number, currency = "IDR") => formatCurrency(amount, currency, locale);
  const signed = (amount: number, currency = "IDR") => (amount < 0 ? `−${money(-amount, currency)}` : money(amount, currency));
  const accountLines =
    accounts.length === 0
      ? ["Belum ada dompet. Tambah tunai, bank, atau e-wallet dulu, yuk!"]
      : [
          lowIsTight && lowest
            ? `${lowest.name} tinggal ${signed(Number(lowest.balance))}. Mau isi dari ${richest?.name}?`
            : `Semua uangmu ada di ${accounts.length} dompet. Aman!`,
          richest ? `Paling penuh: ${richest.name}, isinya ${signed(Number(richest.balance))}.` : "Tambah dompet lain biar rapi.",
          "Pindah uang antar dompet lewat tombol TRANSFER, ya.",
        ];

  const describe = (account: Account) => {
    const tx = lastActivity(account.id);
    if (!tx) return `${t(`types.${account.type}`)} · belum ada transaksi`;
    const incoming = tx.type === "income" || (tx.type === "transfer" && tx.to_account_id === account.id);
    return `${t(`types.${account.type}`)} · terakhir ${tx.note || formatDate(tx.date, locale, { day: "numeric", month: "short" })} ${incoming ? "+" : "−"}${money(Number(tx.amount))}`;
  };
  const accountMenu = (account: Account) => (
    <RowMenu label={`${ct("actions")}: ${account.name}`}>
      <DropdownMenuItem asChild>
        <Link href={`/transactions?account_id=${account.id}`}>Lihat log</Link>
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => handleEdit(account)}>{ct("edit")}</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={() => deleteMutation.mutate(account.id)} className="text-destructive focus:text-destructive">
        {ct("delete")}
      </DropdownMenuItem>
    </RowMenu>
  );
  const handleNew = () => {
    setEditingAccount(null);
    setShowForm(true);
  };

  if (accounts.length === 0) {
    return (
      <div className="flex flex-1 flex-col">
        <PageHeader title="Dompet" description={t("header.description")} />
        <EmptyState
          className="flex-1"
          titleKey="accounts.empty.title"
          descriptionKey="accounts.empty.description"
          actionKey="accounts.empty.action"
          onAction={handleNew}
        />
        {formDialog()}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="Dompet" description={t("header.description")} />

      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-1">
          <Panel hero tone="yellow" label="Total uangmu" right={`${accounts.length} dompet`}>
            <p className={cn("mt-2 truncate text-4xl", totalBalance < 0 && "text-expense")}>{signed(totalBalance)}</p>
            <div className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm">
              <span className="text-income">+{money(monthTotals?.income ?? 0)}</span>
              <span className="text-expense">−{money(monthTotals?.expense ?? 0)}</span>
              <span className="text-muted-foreground">Bulan ini</span>
            </div>
          </Panel>
          <MascotBubble mood={lowIsTight ? "worried" : "happy"} lines={accountLines} />
        </div>

        <div className="flex min-w-0 flex-col gap-7 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <ul className="flex flex-col gap-4">
            {wallets.map((account) => {
              const percent = (Number(account.balance) / maxBalance) * 100;
              const broken = Number(account.balance) < 0;
              return (
                <li key={account.id}>
                  <HpRow
                    name={account.name}
                    value={<span className={broken ? undefined : "text-foreground"}>{signed(Number(account.balance), account.currency)}</span>}
                    percent={percent}
                    tone={broken ? "broken" : hpTone(percent)}
                    note={describe(account)}
                    action={accountMenu(account)}
                  />
                </li>
              );
            })}
          </ul>

          {cards.length > 0 && (
            <section>
              <PixelLabel tone="pink">Kartu kredit = utang</PixelLabel>
              <div className="mt-1.5">
                {cards.map((account) => (
                  <LogRow
                    key={account.id}
                    name={account.name}
                    detail={describe(account)}
                    value={signed(-Number(account.balance), account.currency)}
                    valueClassName="text-expense"
                    action={accountMenu(account)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>

        <section className="min-w-0 lg:col-start-2 lg:row-start-2">
          <PixelLabel tone="sky">Transfer terakhir</PixelLabel>
          <div className="mt-1.5">
            {transfers.length === 0 && <p className="py-0.5 text-muted-foreground">&gt; Belum ada transfer antar dompet</p>}
            {transfers.map((tx) => (
              <LogRow
                key={tx.id}
                name={`${accountName(tx.account_id)} > ${accountName(tx.to_account_id)}`}
                detail={[formatDate(tx.date, locale, { day: "numeric", month: "short" }), tx.note].filter(Boolean).join(" · ")}
                value={money(Number(tx.amount))}
                valueClassName="text-signal"
              />
            ))}
          </div>
        </section>
      </div>

      <div className="mt-auto flex gap-2.5 pt-8">
        <Button asChild className="flex-1 lg:flex-none">
          <Link href="/transactions/new?type=transfer">Transfer</Link>
        </Button>
        <Button variant="yellow" className="flex-1 lg:flex-none" onClick={handleNew}>
          + Dompet baru
        </Button>
      </div>
      {formDialog()}
    </div>
  );

  function formDialog() {
    return (
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingAccount ? t("editTitle") : t("addTitle")}</DialogTitle>
          </DialogHeader>
          <AccountForm key={editingAccount?.id ?? "new"} initialData={editingAccount} onSubmit={(data) => saveMutation.mutate(data)} />
          <DialogFooter>
            <Button variant="secondary" onClick={() => setShowForm(false)}>
              {ct("cancel")}
            </Button>
            <Button type="submit" form="account-form" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? ct("saving") : ct("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
}

function AccountForm({ onSubmit, initialData }: { onSubmit: (data: AccountFormData) => void; initialData: Account | null }) {
  const t = useTranslations("accounts");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AccountFormData>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: initialData?.name || "",
      type: initialData?.type || "bank",
      currency: initialData?.currency || "IDR",
      balance: initialData?.balance || 0,
      icon: initialData?.icon ?? undefined,
      color: initialData?.color ?? undefined,
    },
  });

  return (
    <form id="account-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div>
        <Label>{t("form.nameLabel")}</Label>
        <Input {...register("name")} placeholder={t("form.namePlaceholder")} className="mt-1.5" />
        {errors.name && <p className="mt-1 text-xs normal-case text-destructive">{errors.name.message}</p>}
      </div>

      <div>
        <Label>{t("form.typeLabel")}</Label>
        <Select value={watch("type")} onValueChange={(value) => setValue("type", value as Account["type"])}>
          <SelectTrigger className="mt-1.5">
            <SelectValue placeholder={t("form.typeLabel")} />
          </SelectTrigger>
          <SelectContent>
            {ACCOUNT_TYPES.map((typeObj) => (
              <SelectItem key={typeObj.value} value={typeObj.value}>
                {t(`types.${typeObj.value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label>{t("form.balanceLabel")}</Label>
        <Input {...register("balance", { valueAsNumber: true })} type="number" placeholder="0" className="mt-1.5" />
        {errors.balance && <p className="mt-1 text-xs normal-case text-destructive">{errors.balance.message}</p>}
      </div>
    </form>
  );
}
