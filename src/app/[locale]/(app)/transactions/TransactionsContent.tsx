"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { localNow, toDateStr } from "@/lib/payday";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/common/EmptyState";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Link } from "@/i18n/navigation";
import { downloadCsv } from "@/lib/csv";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Transaction, Category, Account } from "@/types/domain";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { LogRow } from "@/components/common/LogRow";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { PillTabs } from "@/components/common/PillTabs";
import { PixelIcon } from "@/components/common/pixel";
import { RowMenu } from "@/components/common/RowMenu";
import { toast } from "sonner";

interface TransactionsContentProps {
  locale: "id" | "en";
  userId: string;
  initialSearchParams: { [key: string]: string | string[] | undefined };
}

export function TransactionsContent({ locale, userId, initialSearchParams }: TransactionsContentProps) {
  const router = useRouter();
  // Path lengkap termasuk locale (/id/transactions), supaya query filter tidak hilang
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations("transactions");
  const queryClient = useQueryClient();
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories", userId],
    queryFn: async () => {
      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase.from("categories").select("*").eq("user_id", userId).eq("is_active", true);
      return data as Category[];
    },
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts", userId],
    queryFn: async () => {
      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase.from("accounts").select("*").eq("user_id", userId).eq("is_active", true);
      return data as Account[];
    },
  });

  // Filter akun & kategori boleh lebih dari satu: disimpan di URL sebagai daftar id dipisah koma
  const listParam = (key: string) => (searchParams.get(key) || "").split(",").filter(Boolean);
  const selectedAccounts = listParam("account_id");
  const selectedCategories = listParam("category_id");

  const params = new URLSearchParams();
  params.set("user_id", userId);
  if (searchParams.get("type")) params.set("type", searchParams.get("type")!);
  if (selectedCategories.length) params.set("category_id", selectedCategories.join(","));
  if (selectedAccounts.length) params.set("account_id", selectedAccounts.join(","));
  if (searchParams.get("date_from")) params.set("date_from", searchParams.get("date_from")!);
  if (searchParams.get("date_to")) params.set("date_to", searchParams.get("date_to")!);
  if (searchQuery) params.set("search", searchQuery);

  const pageStr = searchParams.get("page") || "1";
  const PAGE_SIZE = 20;

  params.set("page", pageStr);
  params.set("sort", searchParams.get("sort") || "date");
  params.set("order", searchParams.get("order") || "desc");

  // Filter yang sama dipakai untuk daftar dan untuk ekspor CSV
  const applyFilters = <Q extends { eq: Function; in: Function; gte: Function; lte: Function; ilike: Function }>(query: Q): Q => {
    let q: any = query;
    if (params.get("type")) q = q.eq("type", params.get("type"));
    if (selectedCategories.length === 1) q = q.eq("category_id", selectedCategories[0]);
    if (selectedCategories.length > 1) q = q.in("category_id", selectedCategories);
    if (selectedAccounts.length === 1) q = q.eq("account_id", selectedAccounts[0]);
    if (selectedAccounts.length > 1) q = q.in("account_id", selectedAccounts);
    if (params.get("date_from")) q = q.gte("date", params.get("date_from"));
    if (params.get("date_to")) q = q.lte("date", params.get("date_to"));
    if (params.get("search")) q = q.ilike("note", `%${params.get("search")}%`);
    return q;
  };

  const { data: transactionsData, isLoading } = useQuery({
    queryKey: ["transactions", params.toString()],
    queryFn: async () => {
      const supabase = createBrowserSupabaseClient();
      let query = applyFilters(supabase.from("transactions").select("*", { count: "exact" }).eq("user_id", userId));

      const sort = params.get("sort") || "date";
      const order = params.get("order") || "desc";
      query = query.order(sort, { ascending: order === "asc" });
      // Kunci pengurut kedua: transaksi dengan tanggal sama diurutkan berdasarkan waktu input (terbaru di atas)
      query = query.order("created_at", { ascending: false });

      const page = parseInt(params.get("page") || "1");
      const from = (page - 1) * PAGE_SIZE;
      query = query.range(from, from + PAGE_SIZE - 1);

      const { data, count } = await query;
      return { data: (data || []) as Transaction[], count: count || 0 };
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.from("transactions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      // Menghapus transaksi mengubah saldo akun, budget, statistik — segarkan semuanya
      queryClient.invalidateQueries();
    },
  });

  const transactions = transactionsData?.data || [];
  const totalCount = transactionsData?.count || 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = parseInt(pageStr);

  const pushParams = (newParams: URLSearchParams) => {
    router.push(`${pathname}?${newParams.toString()}`);
  };

  const updateFilter = (key: string, value: string | null) => {
    const newParams = new URLSearchParams(searchParams.toString());
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    if (key !== "page") newParams.set("page", "1"); // reset halaman saat filter berubah
    pushParams(newParams);
  };

  const toggleListFilter = (key: "account_id" | "category_id", id: string) => {
    const current = listParam(key);
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    updateFilter(key, next.length ? next.join(",") : null);
  };

  const updateSort = (val: string) => {
    const [s, o] = val.split("_");
    const newParams = new URLSearchParams(searchParams.toString());
    newParams.set("sort", s);
    newParams.set("order", o);
    pushParams(newParams);
  };

  const resetFilters = () => {
    setSearchQuery("");
    router.push(pathname);
  };

  const hasActiveFilters =
    !!searchParams.get("type") || selectedAccounts.length > 0 || selectedCategories.length > 0 ||
    !!searchParams.get("date_from") || !!searchParams.get("date_to") || !!searchQuery;

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const supabase = createBrowserSupabaseClient();
      // Pakai filter yang sama seperti tampilan (tipe, kategori, akun, tanggal, pencarian),
      // tapi TANPA pagination — supaya semua transaksi yang cocok filter ikut ter-export.
      let query = applyFilters(supabase.from("transactions").select("*").eq("user_id", userId));
      query = query.order("date", { ascending: false }).order("created_at", { ascending: false });

      const { data, error } = await query;
      if (error) throw new Error(error.message);

      const rows = (data || []) as Transaction[];
      const header = ["Tanggal", "Tipe", "Kategori", "Akun", "Akun Tujuan", "Catatan", "Jumlah"];
      const lines = rows.map((tx) => {
        const cat = categories.find((c) => c.id === tx.category_id);
        const acc = accounts.find((a) => a.id === tx.account_id);
        const toAcc = accounts.find((a) => a.id === tx.to_account_id);
        const typeLabel = tx.type === "income" ? "Pemasukan" : tx.type === "expense" ? "Pengeluaran" : "Transfer";
        return [
          tx.date.slice(0, 10),
          typeLabel,
          tx.type === "transfer" ? "" : cat?.name,
          acc?.name,
          tx.type === "transfer" ? toAcc?.name : "",
          tx.note,
          Number(tx.amount),
        ];
      });
      downloadCsv(`transaksi-${toDateStr(localNow())}.csv`, [header, ...lines]);
    } catch (e: any) {
      toast.error("Gagal ekspor: " + e.message);
    } finally {
      setIsExporting(false);
    }
  };

  const activeType = searchParams.get("type") || "all";
  const sortValue = `${searchParams.get("sort") || "date"}_${searchParams.get("order") || "desc"}`;
  const groupByDay = sortValue.startsWith("date");
  const filterCount =
    selectedAccounts.length + selectedCategories.length + (searchParams.get("date_from") ? 1 : 0) + (searchParams.get("date_to") ? 1 : 0);

  const filterPanel = (
    <FilterPanel
      accounts={accounts}
      categories={categories}
      selectedAccounts={selectedAccounts}
      selectedCategories={selectedCategories}
      onToggle={toggleListFilter}
      dateFrom={searchParams.get("date_from") || ""}
      dateTo={searchParams.get("date_to") || ""}
      onDate={updateFilter}
      sortValue={sortValue}
      onSort={updateSort}
      sortLabels={{
        label: t("filters.sortLabel"),
        date_desc: t("filters.sortDateDesc"),
        date_asc: t("filters.sortDateAsc"),
        amount_desc: t("filters.sortAmountDesc"),
        amount_asc: t("filters.sortAmountAsc"),
      }}
      hasActiveFilters={hasActiveFilters}
      onReset={resetFilters}
      onExport={handleExport}
      isExporting={isExporting}
    />
  );

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Log"
        description={t("header.description")}
        action={
          <Button asChild>
            <Link href="/transactions/new">+ Catat</Link>
          </Button>
        }
      />

      <div className="mt-5 grid gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <div className="flex gap-2.5">
            <div className="terminal-field flex h-[46px] min-w-0 flex-1 items-center px-2.5 text-lg leading-none">
              <span aria-hidden="true" className="text-cartoon-sky">
                &gt;
              </span>
              <input
                placeholder={t("filters.searchPlaceholder")}
                className="h-full min-w-0 flex-1 bg-transparent pl-1.5 text-cream outline-none placeholder:text-cream/45"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={t("filters.searchPlaceholder")}
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery("")} className="-mr-2.5 flex h-full w-10 items-center justify-center text-cream/70" aria-label="Hapus pencarian">
                  <PixelIcon name="close" className="w-3" />
                </button>
              )}
            </div>
            <Button
              variant={showFilters ? "yellow" : "secondary"}
              className="shrink-0 lg:hidden"
              onClick={() => setShowFilters(!showFilters)}
              aria-expanded={showFilters}
            >
              Filter{filterCount > 0 && ` ${filterCount}`}
            </Button>
          </div>
          <PillTabs
            label="Jenis"
            value={activeType}
            onChange={(value) => updateFilter("type", value === "all" ? null : value)}
            options={[
              { value: "all", label: "Semua" },
              { value: "income", label: "Masuk" },
              { value: "expense", label: "Keluar" },
              { value: "transfer", label: "Transfer" },
            ]}
          />
          {showFilters && <div className="py-1 lg:hidden">{filterPanel}</div>}
        </div>

        <aside className="hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block">{filterPanel}</aside>

        <section className="min-w-0">
          {isLoading ? (
            <p className="py-8 text-muted-foreground motion-safe:animate-pulse">&gt; Memuat…</p>
          ) : transactions.length === 0 ? (
            <EmptyState
              titleKey="transactions.empty.title"
              descriptionKey="transactions.empty.description"
              actionKey="transactions.empty.action"
              onAction={() => router.push(`${pathname}/new`)}
            />
          ) : (
            <>
              {transactions.map((tx, idx) => {
                const day = tx.date.slice(0, 10);
                const startsDay = groupByDay && (idx === 0 || transactions[idx - 1].date.slice(0, 10) !== day);
                return (
                  <div key={tx.id}>
                    {startsDay && (
                      <DayHeader
                        date={day}
                        locale={locale}
                        spent={transactions
                          .filter((other) => other.type === "expense" && other.date.slice(0, 10) === day)
                          .reduce((sum, other) => sum + Number(other.amount), 0)}
                        first={idx === 0}
                      />
                    )}
                    <TransactionRow
                      transaction={tx}
                      categories={categories}
                      accounts={accounts}
                      locale={locale}
                      showDate={!groupByDay}
                      onDelete={(id) => deleteMutation.mutate(id)}
                    />
                  </div>
                );
              })}
              <p className="pt-4 text-sm text-muted-foreground">
                {transactions.length} dari {totalCount} transaksi
              </p>
            </>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-4">
              <Button variant="secondary" size="sm" disabled={currentPage <= 1} onClick={() => updateFilter("page", String(currentPage - 1))}>
                {t("pagination.prev")}
              </Button>
              <span className="text-sm">
                Hal {currentPage}/{totalPages}
              </span>
              <Button variant="yellow" size="sm" disabled={currentPage >= totalPages} onClick={() => updateFilter("page", String(currentPage + 1))}>
                {t("pagination.next")}
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/** Judul per hari: tanggal + total keluar hari itu. */
function DayHeader({ date, locale, spent, first }: { date: string; locale: "id" | "en"; spent: number; first: boolean }) {
  const now = localNow();
  const today = toDateStr(now);
  const yesterday = toDateStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const label =
    date === today ? "Hari ini" : date === yesterday ? "Kemarin" : formatDate(date, locale, { weekday: "short", day: "numeric", month: "short" });
  return (
    <div className={cn("flex items-baseline justify-between gap-3 pb-1", !first && "pt-5")}>
      <PixelLabel tone="sky">{label}</PixelLabel>
      <span className="text-sm text-muted-foreground">{spent > 0 ? `−${formatCurrency(spent, "IDR", locale)}` : "Tanpa jajan"}</span>
    </div>
  );
}

function FilterPanel({
  accounts,
  categories,
  selectedAccounts,
  selectedCategories,
  onToggle,
  dateFrom,
  dateTo,
  onDate,
  sortValue,
  onSort,
  sortLabels,
  hasActiveFilters,
  onReset,
  onExport,
  isExporting,
}: {
  accounts: Account[];
  categories: Category[];
  selectedAccounts: string[];
  selectedCategories: string[];
  onToggle: (key: "account_id" | "category_id", id: string) => void;
  dateFrom: string;
  dateTo: string;
  onDate: (key: string, value: string | null) => void;
  sortValue: string;
  onSort: (value: string) => void;
  sortLabels: Record<string, string>;
  hasActiveFilters: boolean;
  onReset: () => void;
  onExport: () => void;
  isExporting: boolean;
}) {
  return (
    <Panel
      label="Filter"
      tone="yellow"
      right={
        hasActiveFilters && (
          <button type="button" onClick={onReset} className="text-signal">
            Reset &gt;
          </button>
        )
      }
      className="flex flex-col gap-5"
    >
      {accounts.length > 0 && (
        <fieldset>
          <legend className="mb-2 font-pixel text-[9px] leading-normal text-muted-foreground">Dompet</legend>
          <div className="space-y-1">
            {accounts.map((acc) => {
              const checked = selectedAccounts.includes(acc.id);
              return (
                <label key={acc.id} className="flex min-h-[32px] cursor-pointer items-center gap-2.5 leading-none">
                  <input type="checkbox" className="peer sr-only" checked={checked} onChange={() => onToggle("account_id", acc.id)} />
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                      checked ? "bg-primary text-ink" : "bg-segment"
                    )}
                    aria-hidden="true"
                  >
                    {checked && <PixelIcon name="check" className="w-3.5" />}
                  </span>
                  <span className="min-w-0 truncate">{acc.name}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {categories.length > 0 && (
        <div>
          <PixelLabel as="p">Kategori</PixelLabel>
          <div className="mt-2 flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = selectedCategories.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onToggle("category_id", cat.id)}
                  aria-pressed={active}
                  className={cn("h-8 px-2.5 text-sm leading-none", active ? "bg-cartoon-yellow text-ink" : "bg-segment hover:brightness-110")}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <PixelLabel as="p">Tanggal</PixelLabel>
        <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-1">
          <Input type="date" aria-label="Dari tanggal" value={dateFrom} onChange={(e) => onDate("date_from", e.target.value || null)} className="px-2" />
          <Input type="date" aria-label="Sampai tanggal" value={dateTo} onChange={(e) => onDate("date_to", e.target.value || null)} className="px-2" />
        </div>
      </div>

      <div>
        <PixelLabel as="p">{sortLabels.label}</PixelLabel>
        <Select value={sortValue} onValueChange={onSort}>
          <SelectTrigger className="mt-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="date_desc">{sortLabels.date_desc}</SelectItem>
            <SelectItem value="date_asc">{sortLabels.date_asc}</SelectItem>
            <SelectItem value="amount_desc">{sortLabels.amount_desc}</SelectItem>
            <SelectItem value="amount_asc">{sortLabels.amount_asc}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button variant="secondary" onClick={onExport} disabled={isExporting} className="w-full">
        {isExporting ? "Mengekspor…" : "Ekspor CSV"}
      </Button>
    </Panel>
  );
}

function TransactionRow({
  transaction,
  categories,
  accounts,
  locale,
  showDate,
  onDelete,
}: {
  transaction: Transaction;
  categories: Category[];
  accounts: Account[];
  locale: "id" | "en";
  showDate: boolean;
  onDelete: (id: string) => void;
}) {
  const ct = useTranslations("common");
  const category = categories.find((c) => c.id === transaction.category_id)?.name || ct("category");
  const account = accounts.find((a) => a.id === transaction.account_id)?.name || "?";
  const toAccount = accounts.find((a) => a.id === transaction.to_account_id)?.name || "?";
  const isIncome = transaction.type === "income";
  const isTransfer = transaction.type === "transfer";
  const note = transaction.note?.trim();
  const name = isTransfer ? `${account} > ${toAccount}` : note || category;
  const detail = [
    showDate && formatDate(transaction.date, locale, { day: "numeric", month: "short" }),
    isTransfer ? "Transfer" : note && category,
    isTransfer ? note : account,
  ].filter(Boolean);

  return (
    <LogRow
      name={name}
      detail={detail.join(" · ")}
      value={`${isTransfer ? "" : isIncome ? "+" : "−"}${formatCurrency(transaction.amount, "IDR", locale)}`}
      valueClassName={isTransfer ? "text-signal" : isIncome ? "text-income" : "text-expense"}
      action={
        <RowMenu label={`${ct("actions")}: ${name}`}>
          <DropdownMenuItem asChild>
            <Link href={`/transactions/${transaction.id}/edit`}>{ct("edit")}</Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onDelete(transaction.id)} className="text-destructive focus:text-destructive">
            {ct("delete")}
          </DropdownMenuItem>
        </RowMenu>
      }
    />
  );
}
