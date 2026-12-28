"use client";

import { useRefreshData } from "@/hooks/use-refresh-data";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn, formatCurrency } from "@/lib/utils";
import { localNow, toDateStr } from "@/lib/payday";
import { readSplitName, RECEIVABLE_PREFIX } from "@/lib/split";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { HpRow } from "@/components/common/HpBar";
import { celebrateKoin } from "@/components/common/LiveMascot";
import { Panel, PixelLabel, type LabelTone } from "@/components/common/Panel";
import { PillTabs } from "@/components/common/PillTabs";
import { RowMenu } from "@/components/common/RowMenu";
import { MascotBubble } from "@/components/common/MascotBubble";
import {
  debtSchema,
  type DebtFormData,
} from "@/lib/validators/debt";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

interface DebtsContentProps {
  user: any;
  initialDebts: any[];
  dbReady: boolean;
  accounts: any[];
  categories: any[];
  /** Baru saja mencatat patungan: Koin menjelaskan langkah berikutnya. */
  justSplit?: boolean;
}

export function DebtsContent({ user, initialDebts, accounts, categories, justSplit = false }: DebtsContentProps) {
  const t = useTranslations("split");
  const refreshData = useRefreshData();
  const displayDebts = initialDebts;
  const [showForm, setShowForm] = useState(false);
  const [payingDebt, setPayingDebt] = useState<any | null>(null);
  // Default hanya yang masih aktif; yang lunas tetap bisa dilihat lewat filter "Lunas" (riwayat)
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paid">("active");
  const [editingDebt, setEditingDebt] = useState<any | null>(null);
  const [deletingDebt, setDeletingDebt] = useState<any | null>(null);

  const [showSplitTip, setShowSplitTip] = useState(justSplit);
  // Buang ?split=1 dari alamat supaya pesannya tidak muncul lagi saat halaman dimuat ulang
  useEffect(() => {
    if (justSplit) window.history.replaceState(null, "", window.location.pathname);
  }, [justSplit]);

  const now = localNow();
  const today = toDateStr(now);
  const inAWeek = toDateStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7));
  const active = displayDebts.filter((d) => d.status === "active");
  const dueSoon = active.filter((d) => d.due_date && d.due_date <= inAWeek);
  const paidCount = displayDebts.filter((d) => d.status === "paid").length;
  const visible = displayDebts
    .filter((d) => statusFilter === "all" || d.status === statusFilter)
    // Di "Semua", yang masih aktif tampil lebih dulu
    .sort((a, b) => (a.status === b.status ? 0 : a.status === "active" ? -1 : 1));
  const payables = visible.filter((d) => d.type === "payable");
  const receivables = visible.filter((d) => d.type === "receivable");

  const totalPayable = displayDebts
    .filter((d) => d.type === "payable" && d.status === "active")
    .reduce((sum, d) => sum + Number(d.remaining_amount), 0);
  const totalReceivable = displayDebts
    .filter((d) => d.type === "receivable" && d.status === "active")
    .reduce((sum, d) => sum + Number(d.remaining_amount), 0);

  const updateMutation = useMutation({
    mutationFn: async ({ debt, data }: { debt: any; data: DebtFormData }) => {
      // Sisa ikut bergeser sebesar perubahan total, supaya pembayaran yang sudah tercatat tetap terhitung
      const paid = Number(debt.amount) - Number(debt.remaining_amount);
      const remaining = Math.max(0, Number(data.amount) - paid);
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("debts")
        .update({
          name: data.name,
          type: data.type,
          amount: data.amount,
          remaining_amount: remaining,
          due_date: data.due_date || null,
          status: remaining === 0 ? "paid" : "active",
        })
        .eq("id", debt.id);
      if (error) throw error;
    },
    onSuccess: () => {
      setEditingDebt(null);
      setShowForm(false);
      refreshData();
      toast.success("Perubahan disimpan");
    },
    onError: (error: any) => toast.error(error.message || "Gagal menyimpan perubahan"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.from("debts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setDeletingDebt(null);
      refreshData();
      toast.success("Data dihapus. Riwayat pembayarannya tetap ada di Transaksi.");
    },
    onError: (error: any) => toast.error(error.message || "Gagal menghapus"),
  });

  const createMutation = useMutation({
    mutationFn: async (data: DebtFormData) => {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.from("debts").insert({
        name: data.name,
        type: data.type,
        amount: data.amount,
        remaining_amount: data.amount,
        due_date: data.due_date || null,
        user_id: user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setShowForm(false);
      refreshData();
      toast.success("Data berhasil ditambahkan");
    },
    onError: (error: any) => toast.error(error.message || "Gagal menambahkan data"),
  });

  const payMutation = useMutation({
    mutationFn: async ({
      id,
      amount,
      remaining,
      accountId,
      categoryId,
      isPayable,
      debtName,
    }: {
      id: string;
      amount: number;
      remaining: number;
      accountId: string;
      categoryId: string;
      isPayable: boolean;
      debtName: string;
    }) => {
      const supabase = createBrowserSupabaseClient();

      // 1. Catat sebagai transaksi sungguhan supaya saldo akun & riwayat ikut ter-update
      //    (bayar cicilan = expense, terima pembayaran piutang = income)
      const { error: txError } = await supabase.from("transactions").insert({
        user_id: user.id,
        account_id: accountId,
        category_id: categoryId,
        amount,
        type: isPayable ? "expense" : "income",
        date: toDateStr(localNow()),
        note: `${isPayable ? "(Utang) " : RECEIVABLE_PREFIX}${debtName}`,
      });
      if (txError) throw new Error("Gagal mencatat transaksi: " + txError.message);

      // 2. Update sisa utang/piutang
      const newRemaining = Math.max(0, remaining - amount);
      const { error } = await supabase
        .from("debts")
        .update({ remaining_amount: newRemaining, status: newRemaining === 0 ? "paid" : "active" })
        .eq("id", id);
      if (error) throw new Error("Gagal mengupdate sisa: " + error.message);
    },
    onSuccess: () => {
      setPayingDebt(null);
      setShowSplitTip(false);
      refreshData();
      celebrateKoin();
      toast.success("Pembayaran tercatat");
    },
    onError: (error: any) => toast.error(error.message || "Gagal mencatat pembayaran"),
  });

  // Koin mengingatkan yang paling mendesak
  const overdueList = active.filter((d) => d.due_date && d.due_date < today);
  const debtMood = overdueList.length > 0 ? "worried" : "happy";
  const debtLines =
    active.length === 0
      ? ["Tidak ada utang aktif. Mantap!", "Kalau minjemin teman, catat di sini biar nggak lupa."]
      : [
          overdueList.length > 0
            ? `${overdueList[0].type === "payable" ? "Utang ke" : "Piutang dari"} ${overdueList[0].name} lewat jatuh tempo. Yuk, dibereskan!`
            : dueSoon.length > 0
              ? `${dueSoon[0].name} jatuh tempo ${new Date(dueSoon[0].due_date).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}.`
              : "Belum ada yang jatuh tempo minggu ini. Aman!",
          `Total utangmu ${formatCurrency(totalPayable)}, piutangmu ${formatCurrency(totalReceivable)}.`,
          "Tiap kali bayar, bar utangnya makin pendek.",
        ];

  const shortDate = (date: string) => new Date(date).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

  // Bar = sisa yang belum dibayar, jadi makin pendek makin bagus
  const renderDebt = (debt: any) => {
    const left = Number(debt.amount) > 0 ? (Number(debt.remaining_amount) / Number(debt.amount)) * 100 : 0;
    const isPayable = debt.type === "payable";
    const isPaid = debt.status === "paid";
    const isOverdue = !isPaid && !!debt.due_date && debt.due_date < today;
    const split = isPayable ? null : readSplitName(debt.name);

    return (
      <li key={debt.id} className="flex items-start gap-3.5">
        <HpRow
          className="flex-1"
          name={split?.person ?? debt.name}
          value={isPaid ? <span className="text-income">Lunas</span> : <span className={isPayable ? "text-expense" : "text-income"}>{formatCurrency(debt.remaining_amount)}</span>}
          percent={left}
          tone={isPayable ? "red" : "sky"}
          barLabel={`${isPayable ? "Utang" : "Piutang"} ${debt.name}, sisa ${Math.round(left)} persen`}
          note={
            <>
              {split && `${split.event} · `}
              {split && left === 100 ? shortDate(debt.created_at) : `${Math.round(100 - left)}% lunas dari ${formatCurrency(debt.amount)}`}
              {!isPaid && debt.due_date && (
                <span className={isOverdue ? "text-expense" : undefined}>
                  {" "}
                  · {isOverdue ? "lewat tempo" : "tempo"} {shortDate(debt.due_date)}
                </span>
              )}
            </>
          }
          action={
            <RowMenu label={`Aksi untuk ${debt.name}`}>
              <DropdownMenuItem
                onClick={() => {
                  setEditingDebt(debt);
                  setShowForm(true);
                }}
              >
                Ubah
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setDeletingDebt(debt)} className="text-destructive focus:text-destructive">
                Hapus
              </DropdownMenuItem>
            </RowMenu>
          }
        />
        {!isPaid && (
          <Button size="sm" className="mt-1.5" onClick={() => setPayingDebt(debt)}>
            {isPayable ? "Bayar" : "Terima"}
          </Button>
        )}
      </li>
    );
  };

  const column = (title: string, tone: LabelTone, items: any[], emptyText: string, className?: string) => (
    <section className={cn("min-w-0", className)}>
      <PixelLabel tone={tone}>{title}</PixelLabel>
      {items.length === 0 ? (
        <p className="mt-1.5 text-muted-foreground">&gt; {emptyText}</p>
      ) : (
        <ul className="mt-2.5 flex flex-col gap-5">{items.map(renderDebt)}</ul>
      )}
    </section>
  );

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="Utang" description="Bar makin pendek = makin lunas." />

      {displayDebts.length === 0 ? (
        <EmptyState
          className="flex-1"
          titleKey="debts.empty.title"
          descriptionKey="debts.empty.description"
          actionKey="debts.empty.action"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-5 lg:max-w-3xl">
            <Panel tone="pink" label="Kamu berutang">
              <p className="mt-1.5 truncate text-2xl">{formatCurrency(totalPayable)}</p>
              <p className="text-xs text-muted-foreground">{active.filter((d) => d.type === "payable").length} aktif</p>
            </Panel>
            <Panel tone="green" label="Orang berutang">
              <p className="mt-1.5 truncate text-2xl">{formatCurrency(totalReceivable)}</p>
              <p className="text-xs text-muted-foreground">{active.filter((d) => d.type === "receivable").length} aktif</p>
            </Panel>
          </div>

          <MascotBubble
            key={showSplitTip ? "split" : "debts"}
            mood={showSplitTip ? "happy" : debtMood}
            lines={showSplitTip ? [t("saved")] : debtLines}
            className="mt-6 lg:max-w-3xl"
          />

          <PillTabs
            className="mt-6"
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "active", label: "Aktif" },
              { value: "paid", label: `Lunas ${paidCount}` },
              { value: "all", label: "Semua" },
            ]}
          />

          <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-2">
            {column("Utang saya", "pink", payables, "Tidak ada utang di sini")}
            {column("Piutang", "green", receivables, "Tidak ada piutang di sini", showSplitTip ? "order-first lg:order-none" : undefined)}
          </div>

          <div className="mt-auto flex gap-2.5 pt-8">
            <Button asChild size="lg" className="flex-1 px-3 text-[10px] lg:flex-none lg:px-6">
              <Link href="/split">{t("title")}</Link>
            </Button>
            <Button
              variant="yellow"
              size="lg"
              className="flex-1 px-3 text-[9px] lg:flex-none lg:px-6"
              onClick={() => {
                setEditingDebt(null);
                setShowForm(true);
              }}
            >
              + Catat utang
            </Button>
          </div>
        </>
      )}

      <AlertDialog open={!!deletingDebt} onOpenChange={(open) => !open && setDeletingDebt(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus “{deletingDebt?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Data utang/piutang ini akan dihapus. Transaksi pembayaran yang sudah tercatat tetap ada di halaman Transaksi,
              jadi saldo dompet tidak berubah.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingDebt && deleteMutation.mutate(deletingDebt.id)}
              disabled={deleteMutation.isPending}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DebtFormDialog
        open={showForm}
        onOpenChange={(open) => {
          setShowForm(open);
          if (!open) setEditingDebt(null);
        }}
        initialData={editingDebt}
        onSubmit={(data) => (editingDebt ? updateMutation.mutate({ debt: editingDebt, data }) : createMutation.mutate(data))}
        isPending={createMutation.isPending || updateMutation.isPending}
      />
      <PayDebtDialog
        debt={payingDebt}
        accounts={accounts}
        categories={categories}
        onOpenChange={(open) => !open && setPayingDebt(null)}
        onSubmit={(amount, accountId, categoryId) =>
          payingDebt &&
          payMutation.mutate({
            id: payingDebt.id,
            amount,
            remaining: Number(payingDebt.remaining_amount),
            accountId,
            categoryId,
            isPayable: payingDebt.type === "payable",
            debtName: payingDebt.name,
          })
        }
        isPending={payMutation.isPending}
      />
    </div>
  );
}

function DebtFormDialog({
  open,
  onOpenChange,
  initialData,
  onSubmit,
  isPending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData: any | null;
  onSubmit: (data: DebtFormData) => void;
  isPending: boolean;
}) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<DebtFormData>({
    resolver: zodResolver(debtSchema),
    defaultValues: { name: "", type: "payable", amount: 0, due_date: "" },
  });

  // Isi ulang form tiap kali dibuka: data lama saat mengubah, kosong saat menambah
  useEffect(() => {
    if (!open) return;
    reset(
      initialData
        ? { name: initialData.name, type: initialData.type, amount: Number(initialData.amount), due_date: initialData.due_date || "" }
        : { name: "", type: "payable", amount: 0, due_date: "" }
    );
  }, [open, initialData, reset]);

  const submit = (data: DebtFormData) => {
    onSubmit(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initialData ? "Ubah Utang / Piutang" : "Catat Utang / Piutang"}</DialogTitle>
        </DialogHeader>
        <form id="debt-form" onSubmit={handleSubmit(submit)} className="space-y-5">
          <div>
            <Label>Nama</Label>
            <Input {...register("name")} placeholder="Pinjaman Bank / Nama Orang" className="mt-1.5" />
            {errors.name && <p className="mt-1 text-xs normal-case text-destructive">{errors.name.message}</p>}
          </div>
          <div>
            <Label>Jenis</Label>
            <Select value={watch("type")} onValueChange={(v) => setValue("type", v as "payable" | "receivable")}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="payable">Utang Saya (harus dibayar)</SelectItem>
                <SelectItem value="receivable">Piutang (orang berutang ke saya)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Jumlah</Label>
            <Input {...register("amount")} type="number" placeholder="0" className="mt-1.5" />
            {errors.amount && <p className="mt-1 text-xs normal-case text-destructive">{errors.amount.message}</p>}
          </div>
          <div>
            <Label>Jatuh Tempo (opsional)</Label>
            <Input {...register("due_date")} type="date" className="mt-1.5" />
          </div>
        </form>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="debt-form" disabled={isPending}>
            {isPending ? "Menyimpan..." : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PayDebtDialog({
  debt,
  accounts,
  categories,
  onOpenChange,
  onSubmit,
  isPending,
}: {
  debt: any | null;
  accounts: any[];
  categories: any[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (amount: number, accountId: string, categoryId: string) => void;
  isPending: boolean;
}) {
  const paySchema = z.object({
    amount: z.coerce.number().positive("Jumlah harus lebih dari 0"),
    account_id: z.string().min(1, "Pilih dompet terlebih dahulu"),
    category_id: z.string().min(1, "Pilih kategori terlebih dahulu"),
  });
  type PayFormData = z.infer<typeof paySchema>;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<PayFormData>({
    resolver: zodResolver(paySchema),
    defaultValues: { amount: 0, account_id: "", category_id: "" },
  });

  // Tiap kali dibuka mulai dari awal; bagian patungan langsung terisi sisanya karena biasanya dibayar sekaligus
  useEffect(() => {
    if (!debt) return;
    const isSplit = debt.type === "receivable" && readSplitName(debt.name);
    reset({ amount: isSplit ? Number(debt.remaining_amount) : 0, account_id: "", category_id: "" });
  }, [debt, reset]);

  const isPayable = debt?.type === "payable";
  const relevantCategories = categories.filter((c) => c.type === (isPayable ? "expense" : "income"));

  const submit = (data: PayFormData) => {
    onSubmit(data.amount, data.account_id, data.category_id);
    reset();
  };

  return (
    <Dialog open={!!debt} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isPayable ? "Bayar Cicilan" : "Terima Pembayaran"}: {debt?.name}
          </DialogTitle>
        </DialogHeader>
        <form id="pay-debt-form" onSubmit={handleSubmit(submit)} className="space-y-4">
          <div>
            <Label>Jumlah</Label>
            <Input {...register("amount")} type="number" placeholder="0" autoFocus className="mt-1.5" />
            {errors.amount && <p className="mt-1 text-xs normal-case text-destructive">{errors.amount.message}</p>}
            {debt && <p className="mt-2 text-xs text-muted-foreground">Sisa saat ini: {formatCurrency(debt.remaining_amount)}</p>}
          </div>

          <div>
            <Label>
              {isPayable ? "Bayar dari dompet" : "Terima ke dompet"}
            </Label>
            <Select value={watch("account_id")} onValueChange={(v) => setValue("account_id", v)}>
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="Pilih dompet" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.name} ({formatCurrency(acc.balance)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.account_id && <p className="mt-1 text-xs normal-case text-destructive">{errors.account_id.message}</p>}
          </div>

          <div>
            <Label>Kategori</Label>
            <Select value={watch("category_id")} onValueChange={(v) => setValue("category_id", v)}>
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="Pilih kategori" />
              </SelectTrigger>
              <SelectContent>
                {relevantCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category_id && <p className="mt-1 text-xs normal-case text-destructive">{errors.category_id.message}</p>}
          </div>
        </form>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="pay-debt-form" disabled={isPending}>
            {isPending ? "Menyimpan..." : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
