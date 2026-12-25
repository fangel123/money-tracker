"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { cn, formatCurrency } from "@/lib/utils";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useRefreshData } from "@/hooks/use-refresh-data";
import {
  FREQUENCY_LABEL,
  anchorDayOf,
  todayJakarta,
  upcomingOccurrence,
  type RecurringRuleConfig,
} from "@/lib/recurring";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/PageHeader";
import { LogRow } from "@/components/common/LogRow";
import { DialogBox, MascotBubble } from "@/components/common/MascotBubble";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { RowMenu } from "@/components/common/RowMenu";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export interface RecurringItem {
  id: string;
  type: "income" | "expense" | "transfer";
  amount: number;
  date: string;
  lastDate: string;
  note: string | null;
  recurring_rule: RecurringRuleConfig;
  category: { name: string; color: string | null; icon: string | null } | null;
  accountName: string;
  toAccountName: string | null;
}

/** Perkiraan nilai per bulan, untuk ringkasan di atas. */
function monthlyEquivalent(amount: number, rule: RecurringRuleConfig) {
  const n = Math.max(1, rule.interval || 1);
  const perPeriod = { daily: 30, weekly: 30 / 7, monthly: 1, yearly: 1 / 12 }[rule.frequency];
  return (Number(amount) * perPeriod) / n;
}

function describe(rule: RecurringRuleConfig, date: string) {
  const n = Math.max(1, rule.interval || 1);
  const base = n > 1 ? `Tiap ${n} ${({ daily: "hari", weekly: "minggu", monthly: "bulan", yearly: "tahun" })[rule.frequency]}` : FREQUENCY_LABEL[rule.frequency];
  if (rule.frequency !== "monthly") return base;
  const day = rule.day || anchorDayOf(date);
  return rule.follow_payday ? `${base} · tgl ${day}, ikut gajian` : `${base} · tgl ${day}`;
}

const formatDay = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" });

export function RecurringContent({
  items,
  payday,
  lastSalary,
}: {
  items: RecurringItem[];
  payday: number | null;
  lastSalary: { id: string; date: string; amount: number } | null;
}) {
  const refreshData = useRefreshData();
  const [stopping, setStopping] = useState<RecurringItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const today = todayJakarta();

  const active = items.filter((i) => !i.recurring_rule.paused);
  const monthlyIncome = active.filter((i) => i.type === "income").reduce((s, i) => s + monthlyEquivalent(i.amount, i.recurring_rule), 0);
  const monthlyExpense = active.filter((i) => i.type === "expense").reduce((s, i) => s + monthlyEquivalent(i.amount, i.recurring_rule), 0);
  const hasSalary = items.some((i) => i.type === "income");

  const updateRule = async (item: RecurringItem, patch: Partial<RecurringRuleConfig>, extra: Record<string, unknown> = {}, message: string) => {
    setBusyId(item.id);
    const { error } = await createBrowserSupabaseClient()
      .from("transactions")
      .update({ recurring_rule: { ...item.recurring_rule, ...patch }, ...extra })
      .eq("id", item.id);
    setBusyId(null);
    if (error) {
      toast.error(error.message || "Gagal menyimpan");
      return;
    }
    toast.success(message);
    refreshData();
  };

  const pause = (item: RecurringItem) => updateRule(item, { paused: true }, {}, "Dijeda. Tidak ada transaksi baru sampai dilanjutkan.");
  // Lanjutkan tanpa membuat susulan untuk tanggal yang terlewat selama dijeda
  const resume = (item: RecurringItem) => updateRule(item, { paused: false, resume_from: today }, {}, "Dilanjutkan.");
  const stop = (item: RecurringItem) =>
    updateRule(item, { end_date: today }, { is_recurring: false }, "Dihentikan. Transaksi yang sudah tercatat tetap ada.");

  // Koin menyebut yang paling dekat akan tercatat
  const upcoming = active
    .map((item) => ({ item, next: upcomingOccurrence(item.lastDate, item.recurring_rule, anchorDayOf(item.date), today) }))
    .filter((x): x is { item: RecurringItem; next: string } => Boolean(x.next))
    .sort((a, b) => a.next.localeCompare(b.next));
  const soonest = upcoming[0];
  const recurringLines =
    items.length === 0
      ? ["Belum ada yang rutin. Gaji, kos, langganan bisa aku catat otomatis, lho!"]
      : [
          soonest
            ? `Berikutnya: ${soonest.item.note || soonest.item.category?.name || "transaksi rutin"} ${formatCurrency(Number(soonest.item.amount))}, ${formatDay(soonest.next)}.`
            : "Semua yang rutin sedang dijeda.",
          `Sebulan kira-kira masuk ${formatCurrency(Math.round(monthlyIncome))} dan keluar ${formatCurrency(Math.round(monthlyExpense))} otomatis.`,
          "Aku yang catat, kamu tinggal santai.",
        ];

  const leftover = Math.round(monthlyIncome - monthlyExpense);
  const sections = [
    { title: "Aktif", tone: "green" as const, items: items.filter((i) => !i.recurring_rule.paused) },
    { title: "Dijeda", tone: "muted" as const, items: items.filter((i) => i.recurring_rule.paused) },
  ].filter((section) => section.items.length > 0);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="Rutin" description="Gaji, tagihan, dan langganan tercatat otomatis." />

      <div className="mt-5 grid gap-x-10 gap-y-7 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-1">
          {items.length > 0 && (
            <Panel hero tone="yellow" label="Tiap bulan" right="Perkiraan">
              <LogRow className="mt-1.5 py-0.5" name="Masuk" value={`+${formatCurrency(Math.round(monthlyIncome))}`} valueClassName="text-income" />
              <LogRow className="py-0.5" name="Keluar" value={`−${formatCurrency(Math.round(monthlyExpense))}`} valueClassName="text-expense" />
              <LogRow
                className="py-0.5"
                name="Sisa"
                value={`${leftover < 0 ? "−" : ""}${formatCurrency(Math.abs(leftover))}`}
                valueClassName={leftover < 0 ? "text-expense" : "text-gold"}
              />
            </Panel>
          )}
          <MascotBubble mood="happy" lines={recurringLines} />

          {!hasSalary && (
            <section>
              <DialogBox>
                Catat gaji otomatis tiap bulan{payday ? ` tanggal ${payday}` : ""}? Kalau jatuh Sabtu/Minggu, maju ke Jumat.
              </DialogBox>
              <p className="mt-3 text-sm normal-case text-muted-foreground">
                {lastSalary &&
                  `Patokannya gaji terakhirmu (${formatDay(lastSalary.date)}, ${formatCurrency(lastSalary.amount)}), jadi tidak ada yang dobel. `}
                {!payday && "Atur dulu tanggal gajian di Pengaturan supaya ikut aturan Sabtu/Minggu."}
              </p>
              <Button asChild className="mt-3 w-full">
                <Link
                  href={
                    lastSalary
                      ? `/transactions/${lastSalary.id}/edit?recurring=1&payday=1`
                      : "/transactions/new?type=income&recurring=1&payday=1"
                  }
                >
                  Atur gaji
                </Link>
              </Button>
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-7 lg:col-start-1 lg:row-start-1">
          {items.length === 0 && (
            <p className="normal-case text-muted-foreground">
              Tagihan internet, kos, langganan, atau cicilan bisa dicatat otomatis. Tekan tombol di bawah, atau aktifkan “Transaksi berulang” saat
              mencatat transaksi.
            </p>
          )}
          {sections.map((section) => (
            <section key={section.title}>
              <PixelLabel tone={section.tone}>{section.title}</PixelLabel>
              <div className="mt-1.5 flex flex-col gap-1.5">
                {section.items.map((item) => {
                  const rule = item.recurring_rule;
                  const paused = Boolean(rule.paused);
                  const next = upcomingOccurrence(item.lastDate, rule, anchorDayOf(item.date), today);
                  const title =
                    item.note || (item.type === "transfer" ? `${item.accountName} > ${item.toAccountName}` : item.category?.name) || "Transaksi rutin";
                  return (
                    <LogRow
                      key={item.id}
                      className={paused ? "opacity-70" : undefined}
                      name={title}
                      detail={
                        <>
                          {describe(rule, item.date)} · {item.accountName}
                          <span className={cn("block truncate", !paused && next && "text-gold")}>
                            {paused ? "Dijeda" : next ? `Berikutnya ${formatDay(next)}` : "Selesai"}
                          </span>
                        </>
                      }
                      value={`${item.type === "income" ? "+" : item.type === "expense" ? "−" : ""}${formatCurrency(Number(item.amount))}`}
                      valueClassName={item.type === "income" ? "text-income" : item.type === "expense" ? "text-expense" : "text-signal"}
                      action={
                        <RowMenu label={`Aksi untuk ${title}`}>
                          <DropdownMenuItem disabled={busyId === item.id} onClick={() => (paused ? resume(item) : pause(item))}>
                            {paused ? "Lanjutkan" : "Jeda"}
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/transactions/${item.id}/edit`}>Ubah</Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => setStopping(item)} className="text-destructive focus:text-destructive">
                            Hentikan
                          </DropdownMenuItem>
                        </RowMenu>
                      }
                    />
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="mt-auto pt-8">
        <Button asChild variant="yellow" size="lg" className="w-full lg:w-auto">
          <Link href="/transactions/new?recurring=1">+ Rutin baru</Link>
        </Button>
      </div>

      <AlertDialog open={!!stopping} onOpenChange={(open) => !open && setStopping(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hentikan “{stopping?.note || stopping?.category?.name || "transaksi rutin"}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Tidak akan ada transaksi baru lagi. Transaksi yang sudah tercatat tetap ada di halaman Transaksi. Kalau hanya ingin berhenti sementara, pakai Jeda.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (stopping) stop(stopping);
                setStopping(null);
              }}
            >
              Hentikan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
