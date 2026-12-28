"use client";

import { useRefreshData } from "@/hooks/use-refresh-data";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import { localNow, toDateStr } from "@/lib/payday";
import { PageHeader } from "@/components/common/PageHeader";
import { celebrateKoin } from "@/components/common/LiveMascot";
import { HpBar, HpRow } from "@/components/common/HpBar";
import { LogRow } from "@/components/common/LogRow";
import { MascotBubble } from "@/components/common/MascotBubble";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { EmptyState } from "@/components/common/EmptyState";
import {
  goalSchema,
  type GoalFormData,
} from "@/lib/validators/goal";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

interface GoalsContentProps {
  user: any;
  initialGoals: any[];
  dbReady: boolean;
  accounts: any[];
  categories: any[];
}

export function GoalsContent({ user, initialGoals, dbReady, accounts, categories }: GoalsContentProps) {
  const router = useRouter();
  const refreshData = useRefreshData();
  const displayGoals = initialGoals;
  const [showForm, setShowForm] = useState(false);
  const [contributingTo, setContributingTo] = useState<any | null>(null);

  const totalCurrent = displayGoals.reduce((sum, g) => sum + Number(g.current_amount), 0);
  const totalTarget = displayGoals.reduce((sum, g) => sum + Number(g.target_amount), 0);

  // Setoran tabungan dicatat sebagai transaksi bernote "(Tabungan) <nama goal>"
  const SAVING_PREFIX = "(Tabungan) ";
  const { data: deposits = [] } = useQuery({
    queryKey: ["transactions", user.id, "goal-deposits"],
    queryFn: async () => {
      const supabase = createBrowserSupabaseClient();
      const { data } = await supabase
        .from("transactions")
        .select("id, amount, date, note, account_id")
        .eq("user_id", user.id)
        .like("note", `${SAVING_PREFIX}%`)
        .order("date", { ascending: false })
        .limit(50);
      return ((data || []) as { id: string; amount: number; date: string; note: string | null; account_id: string }[]).filter((tx) =>
        tx.note?.startsWith(SAVING_PREFIX)
      );
    },
    enabled: dbReady,
  });

  const now = localNow();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const depositsThisMonth = deposits.filter((d) => d.date.startsWith(monthPrefix));
  const savedThisMonth = depositsThisMonth.reduce((sum, d) => sum + Number(d.amount), 0);

  const nearestGoal = displayGoals
    .filter((g) => g.deadline && Number(g.current_amount) < Number(g.target_amount))
    .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)))[0];
  const goalPercent = (g: { current_amount: number; target_amount: number }) =>
    Number(g.target_amount) > 0 ? Math.min(100, Math.round((Number(g.current_amount) / Number(g.target_amount)) * 100)) : 0;
  const monthYear = (date: string) => new Date(date).toLocaleDateString("id-ID", { month: "short", year: "numeric" });
  const accountName = (id: string) => accounts.find((a) => a.id === id)?.name ?? "dompet";

  const createMutation = useMutation({
    mutationFn: async (data: GoalFormData) => {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.from("goals").insert({
        name: data.name,
        target_amount: data.target_amount,
        current_amount: data.current_amount,
        deadline: data.deadline || null,
        user_id: user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setShowForm(false);
      refreshData();
      toast.success("Target tabungan ditambahkan");
    },
    onError: (error: any) => toast.error(error.message || "Gagal menambahkan target"),
  });

  const contributeMutation = useMutation({
    mutationFn: async ({
      id,
      amount,
      current,
      accountId,
      categoryId,
      goalName,
    }: {
      id: string;
      amount: number;
      current: number;
      accountId: string;
      categoryId: string;
      goalName: string;
    }) => {
      const supabase = createBrowserSupabaseClient();

      // 1. Catat sebagai transaksi pengeluaran sungguhan supaya saldo akun & riwayat ikut ter-update
      const { error: txError } = await supabase.from("transactions").insert({
        user_id: user.id,
        account_id: accountId,
        category_id: categoryId,
        amount,
        type: "expense",
        date: toDateStr(localNow()),
        note: `(Tabungan) ${goalName}`,
      });
      if (txError) throw new Error("Gagal mencatat transaksi: " + txError.message);

      // 2. Update jumlah terkumpul di goal
      const { error } = await supabase
        .from("goals")
        .update({ current_amount: current + amount })
        .eq("id", id);
      if (error) throw new Error("Gagal mengupdate tabungan: " + error.message);
    },
    onSuccess: () => {
      setContributingTo(null);
      refreshData();
      celebrateKoin();
      toast.success("Tabungan berhasil ditambahkan");
    },
    onError: (error: any) => toast.error(error.message || "Gagal menabung"),
  });

  const totalPercent = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0;
  const done = displayGoals.filter((g) => goalPercent(g) >= 100).length;
  const lines = [
    nearestGoal
      ? `${nearestGoal.name} jatuh tempo ${monthYear(nearestGoal.deadline)}. Baru ${goalPercent(nearestGoal)}%, ayo tambah!`
      : done > 0
        ? `${done} misi sudah tercapai. Keren!`
        : "Sedikit-sedikit, lama-lama jadi bukit koin.",
    savedThisMonth > 0
      ? `Bulan ini kamu sudah nabung ${formatCurrency(savedThisMonth)} dalam ${depositsThisMonth.length} kali setor.`
      : "Bulan ini belum ada setoran. Mulai dari yang kecil, yuk!",
  ];

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="Misi tabungan" description="Wujudkan impian finansialmu." />

      {displayGoals.length === 0 ? (
        <EmptyState
          className="flex-1"
          titleKey="goals.empty.title"
          descriptionKey="goals.empty.description"
          actionKey="goals.empty.action"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <>
          <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
            <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-1">
              <Panel hero tone="green" label="Terkumpul" right={`${Math.min(100, Math.round(totalPercent))}%`}>
                <HpBar size="lg" tone="green" percent={totalPercent} label={`Semua misi, ${Math.round(totalPercent)} persen terkumpul`} className="mt-2.5" />
                <div className="mt-2 flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate text-4xl">{formatCurrency(totalCurrent)}</span>
                  <span className="shrink-0 text-muted-foreground">/ {formatCurrency(totalTarget)}</span>
                </div>
              </Panel>
              <MascotBubble mood={done > 0 ? "celebrate" : "happy"} lines={lines} />
            </div>

            <ul className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-span-2 lg:row-start-1">
              {displayGoals.map((goal) => {
                const progress = goalPercent(goal);
                const isCompleted = progress >= 100;
                // Setoran per bulan yang dibutuhkan supaya tepat waktu
                const monthsLeft = goal.deadline
                  ? Math.max(
                      1,
                      (new Date(goal.deadline).getFullYear() - now.getFullYear()) * 12 + new Date(goal.deadline).getMonth() - now.getMonth()
                    )
                  : null;
                const perMonth = monthsLeft ? Math.ceil((Number(goal.target_amount) - Number(goal.current_amount)) / monthsLeft) : null;
                const note = [
                  `${formatCurrency(goal.current_amount)} / ${formatCurrency(goal.target_amount)}`,
                  goal.deadline && `target ${monthYear(goal.deadline)}`,
                  !isCompleted && perMonth !== null && perMonth > 0 && `${formatCurrency(perMonth)} per bulan`,
                ].filter(Boolean);
                return (
                  <li key={goal.id} className="flex items-start gap-3.5">
                    <HpRow
                      className="flex-1"
                      name={goal.name}
                      value={isCompleted ? <span className="text-income">Tercapai!</span> : `${progress}%`}
                      percent={progress}
                      tone={isCompleted ? "green" : "sky"}
                      barLabel={`${goal.name}, ${progress} persen terkumpul`}
                      note={note.join(" · ")}
                    />
                    {!isCompleted && (
                      <Button size="sm" className="mt-1.5" onClick={() => setContributingTo(goal)} aria-label={`Isi ${goal.name}`}>
                        Isi
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>

            {deposits.length > 0 && (
              <section className="min-w-0 lg:col-start-2 lg:row-start-2">
                <PixelLabel tone="sky">Log nabung</PixelLabel>
                <div className="mt-1.5">
                  {deposits.slice(0, 8).map((d) => (
                    <LogRow
                      key={d.id}
                      name={(d.note || "").slice(SAVING_PREFIX.length)}
                      detail={`${new Date(d.date).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} · dari ${accountName(d.account_id)}`}
                      value={`+${formatCurrency(d.amount)}`}
                      valueClassName="text-income"
                    />
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="mt-auto pt-8">
            <Button variant="yellow" size="lg" className="w-full lg:w-auto" onClick={() => setShowForm(true)}>
              + Misi baru
            </Button>
          </div>
        </>
      )}

      <GoalFormDialog
        open={showForm}
        onOpenChange={setShowForm}
        onSubmit={(data) => createMutation.mutate(data)}
        isPending={createMutation.isPending}
      />
      <ContributeDialog
        goal={contributingTo}
        accounts={accounts}
        categories={categories}
        onOpenChange={(open) => !open && setContributingTo(null)}
        onSubmit={(amount, accountId, categoryId) =>
          contributingTo &&
          contributeMutation.mutate({
            id: contributingTo.id,
            amount,
            current: Number(contributingTo.current_amount),
            accountId,
            categoryId,
            goalName: contributingTo.name,
          })
        }
        isPending={contributeMutation.isPending}
      />
    </div>
  );
}

function GoalFormDialog({
  open,
  onOpenChange,
  onSubmit,
  isPending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: GoalFormData) => void;
  isPending: boolean;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GoalFormData>({
    resolver: zodResolver(goalSchema),
    defaultValues: { name: "", target_amount: 0, current_amount: 0, deadline: "" },
  });

  const submit = (data: GoalFormData) => {
    onSubmit(data);
    reset();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Misi baru</DialogTitle>
        </DialogHeader>
        <form id="goal-form" onSubmit={handleSubmit(submit)} className="space-y-5">
          <div>
            <Label>Nama Target</Label>
            <Input {...register("name")} placeholder="Dana Darurat" className="mt-1.5" />
            {errors.name && <p className="mt-1 text-xs normal-case text-destructive">{errors.name.message}</p>}
          </div>
          <div>
            <Label>Target Jumlah</Label>
            <Input {...register("target_amount")} type="number" placeholder="0" className="mt-1.5" />
            {errors.target_amount && <p className="mt-1 text-xs normal-case text-destructive">{errors.target_amount.message}</p>}
          </div>
          <div>
            <Label>Sudah Terkumpul (opsional)</Label>
            <Input {...register("current_amount")} type="number" placeholder="0" className="mt-1.5" />
          </div>
          <div>
            <Label>Target Tanggal (opsional)</Label>
            <Input {...register("deadline")} type="date" className="mt-1.5" />
          </div>
        </form>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="goal-form" disabled={isPending}>
            {isPending ? "Menyimpan..." : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ContributeDialog({
  goal,
  accounts,
  categories,
  onOpenChange,
  onSubmit,
  isPending,
}: {
  goal: any | null;
  accounts: any[];
  categories: any[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (amount: number, accountId: string, categoryId: string) => void;
  isPending: boolean;
}) {
  const contributeSchema = z.object({
    amount: z.coerce.number().positive("Jumlah harus lebih dari 0"),
    account_id: z.string().min(1, "Pilih dompet terlebih dahulu"),
    category_id: z.string().min(1, "Pilih kategori terlebih dahulu"),
  });
  type ContributeFormData = z.infer<typeof contributeSchema>;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ContributeFormData>({
    resolver: zodResolver(contributeSchema),
    defaultValues: { amount: 0, account_id: "", category_id: "" },
  });

  const expenseCategories = categories.filter((c) => c.type === "expense");

  const submit = (data: ContributeFormData) => {
    onSubmit(data.amount, data.account_id, data.category_id);
    reset();
  };

  return (
    <Dialog open={!!goal} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Isi Tabungan: {goal?.name}</DialogTitle>
        </DialogHeader>
        <form id="contribute-form" onSubmit={handleSubmit(submit)} className="space-y-4">
          <div>
            <Label>Jumlah</Label>
            <Input {...register("amount")} type="number" placeholder="0" autoFocus className="mt-1.5" />
            {errors.amount && <p className="mt-1 text-xs normal-case text-destructive">{errors.amount.message}</p>}
          </div>

          <div>
            <Label>Dari dompet</Label>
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
                {expenseCategories.map((cat) => (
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
          <Button type="submit" form="contribute-form" disabled={isPending}>
            {isPending ? "Menyimpan..." : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
