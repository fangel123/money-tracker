"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, cn } from "@/lib/utils";
import { PageHeader } from "@/components/common/PageHeader";
import { MascotBubble } from "@/components/common/MascotBubble";
import { EmptyState } from "@/components/common/EmptyState";
import { HpBar, HpRow } from "@/components/common/HpBar";
import { LogRow } from "@/components/common/LogRow";
import { Panel, PixelLabel, type LabelTone } from "@/components/common/Panel";
import { PillTabs } from "@/components/common/PillTabs";
import { PixelIcon } from "@/components/common/pixel";
import { RowMenu } from "@/components/common/RowMenu";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { createPlanner, createPlannerItem, realizePlannerItem, unrealizePlannerItem, updatePlannerItem, deletePlannerItem, updatePlanner, deletePlanner, carryOverUnpaidItems } from "./actions";

const INDONESIAN_MONTHS = [
  "januari", "februari", "maret", "april", "mei", "juni",
  "juli", "agustus", "september", "oktober", "november", "desember",
];

// Coba tebak nama bulan berikutnya dari judul planner sekarang, mis. "September 2026" -> "Oktober 2026".
// Kalau polanya tidak ketemu, fallback ke "<judul lama> (Lanjutan)".
function guessNextMonthTitle(currentTitle: string): string {
  const match = currentTitle.match(/([A-Za-zÀ-ÿ]+)\s+(\d{4})/);
  if (match) {
    const monthIdx = INDONESIAN_MONTHS.indexOf(match[1].toLowerCase());
    if (monthIdx !== -1) {
      const year = parseInt(match[2], 10);
      const nextMonthIdx = (monthIdx + 1) % 12;
      const nextYear = nextMonthIdx === 0 ? year + 1 : year;
      const capitalized = INDONESIAN_MONTHS[nextMonthIdx].charAt(0).toUpperCase() + INDONESIAN_MONTHS[nextMonthIdx].slice(1);
      return `${capitalized} ${nextYear}`;
    }
  }
  return `${currentTitle} (Lanjutan)`;
}

export function PlannerContent({ user, initialPlanners, initialItems, accounts, categories }: any) {
  const [activeTab, setActiveTab] = useState(initialPlanners[0]?.id || "new");
  // Bayar/batal membuat atau menghapus transaksi, cache halaman lain (Transaksi, Dashboard, Akun) perlu disegarkan
  const queryClient = useQueryClient();
  
  // Modals state
  const [isAddTabOpen, setIsAddTabOpen] = useState(false);
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [isPayOpen, setIsPayOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<any>(null);
  
  const [activeCategory, setActiveCategory] = useState<any>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  // Form states
  const [tabTitle, setTabTitle] = useState("");
  const [duplicateFromId, setDuplicateFromId] = useState("none");
  const [isEditTabOpen, setIsEditTabOpen] = useState(false);
  const [isDeletePlannerOpen, setIsDeletePlannerOpen] = useState(false);
  const [isEditItemOpen, setIsEditItemOpen] = useState(false);
  const [editTabTitle, setEditTabTitle] = useState("");
  
  const [itemData, setItemData] = useState({ name: "", amount: "", type: "expense", tag: "" });
  const [payData, setPayData] = useState({ accountId: "", categoryId: "", toAccountId: "" });
  const [payAsTransfer, setPayAsTransfer] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCarryOverOpen, setIsCarryOverOpen] = useState(false);
  const [carryOverTitle, setCarryOverTitle] = useState("");

  const activePlanner = initialPlanners.find((p: any) => p.id === activeTab);
  const activeItems = initialItems.filter((i: any) => i.planner_id === activeTab);

  const handleAddTab = async (e: any) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const p = await createPlanner(tabTitle, "", "", duplicateFromId === "none" ? undefined : duplicateFromId);
      setActiveTab(p.id);
      setIsAddTabOpen(false);
      setTabTitle("");
      setDuplicateFromId("none");
    } catch (e) {
      toast.error("Gagal membuat rencana");
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDeleteTab = async () => {
    try {
      await deletePlanner(activeTab);
      const remainingPlanners = initialPlanners.filter((p: any) => p.id !== activeTab);
      setActiveTab(remainingPlanners[0]?.id || "new");
      setIsDeletePlannerOpen(false);
    } catch (e) {
      toast.error("Gagal menghapus rencana");
    }
  };

  const handleDeleteTab = () => {
    setIsDeletePlannerOpen(true);
  };

  const handleEditTab = async (e: any) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await updatePlanner(activeTab, editTabTitle);
      setIsEditTabOpen(false);
    } catch (e) {
      toast.error("Gagal mengubah nama rencana");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = () => {
    if (!activePlanner) return;
    setEditTabTitle(activePlanner.title);
    setIsEditTabOpen(true);
  };

  const openCarryOverModal = () => {
    if (!activePlanner) return;
    setCarryOverTitle(guessNextMonthTitle(activePlanner.title));
    setIsCarryOverOpen(true);
  };

  const unpaidCount = activeItems.filter(
    (i: any) => !(i.status_tag?.includes("lunas") || i.status_tag?.includes("diterima"))
  ).length;

  const handleCarryOver = async (e: any) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await carryOverUnpaidItems(activeTab, carryOverTitle);
      setActiveTab(result.planner.id);
      setIsCarryOverOpen(false);
    } catch (e: any) {
      toast.error(e.message || "Gagal melanjutkan ke bulan berikutnya");
    } finally {
      setIsSubmitting(false);
    }
  };

  
  const handleUnrealize = async (item: any) => {
    setIsSubmitting(true);
    try {
      const result = await unrealizePlannerItem(item.id);
      queryClient.invalidateQueries();
      if (!result.deletedTransaction) {
        // Item lama yang dibayar sebelum fitur tautan ada: transaksinya tidak diketahui, jadi tidak bisa dihapus otomatis
        toast.warning("Status lunas dibatalkan, tapi transaksi lamanya tidak ikut terhapus (item ini dibayar sebelum fitur tautan ada). Kalau perlu, hapus manual di halaman Transaksi supaya saldo kembali.");
      }
    } catch(e: any) {
      toast.error(e?.message || "Gagal membatalkan realisasi");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditItemModal = (item: any) => {
    setSelectedItem(item);
    setItemData({
      name: item.name,
      amount: item.amount.toString(),
      type: item.type,
      tag: item.status_tag || ""
    });
    setIsEditItemOpen(true);
  };

  const handleEditItemSubmit = async (e: any) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await updatePlannerItem(selectedItem.id, itemData.name, Number(itemData.amount));
      setIsEditItemOpen(false);
    } catch(e) {
      toast.error("Gagal mengupdate item");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddItem = async (e: any) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await createPlannerItem(activeTab, activeCategory, itemData.type as any, itemData.name, Number(itemData.amount), itemData.tag);
      setIsAddItemOpen(false);
      setItemData({ name: "", amount: "", type: "expense", tag: "" });
    } catch (e) {
      toast.error("Gagal menambah item");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePay = async (e: any) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await realizePlannerItem(
        selectedItem.id,
        selectedItem.amount,
        selectedItem.type,
        selectedItem.name,
        payData.accountId,
        payData.categoryId,
        payAsTransfer ? payData.toAccountId : undefined
      );
      setIsPayOpen(false);
      queryClient.invalidateQueries();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setIsSubmitting(true);
    try {
      await deletePlannerItem(itemToDelete.id);
      setItemToDelete(null);
    } catch (e: any) {
      toast.error("Gagal menghapus: " + e.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const isDone = (item: any) => Boolean(item.status_tag?.includes("lunas") || item.status_tag?.includes("diterima"));

  const openPay = (item: any) => {
    setSelectedItem(item);
    setPayData({ accountId: "", categoryId: "", toAccountId: "" });
    setPayAsTransfer(false);
    setIsPayOpen(true);
  };

  const renderGroup = (title: string, catKey: string, type: "income" | "expense", tone: LabelTone) => {
    const items = activeItems.filter((i: any) => i.category === catKey);
    const subtotal = items.reduce((sum: number, i: any) => sum + Number(i.amount), 0);
    const sign = type === "expense" ? "−" : "+";

    return (
      <section className="min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <PixelLabel tone={tone}>{title}</PixelLabel>
          <span className="shrink-0 text-sm text-muted-foreground">
            {sign}
            {formatCurrency(subtotal)}
          </span>
        </div>
        <ul className="mt-2 flex flex-col gap-1.5">
          {items.map((item: any) => {
            const done = isDone(item);
            return (
              <li key={item.id} className="flex items-start gap-2.5">
                <button
                  type="button"
                  aria-pressed={done}
                  aria-label={done ? `Batalkan ${item.name}` : `${item.type === "expense" ? "Bayar" : "Terima"} ${item.name}`}
                  title={done ? "Batalkan" : item.type === "expense" ? "Bayar" : "Terima"}
                  disabled={isSubmitting}
                  onClick={() => (done ? handleUnrealize(item) : openPay(item))}
                  className={cn(
                    "mt-1 flex h-7 w-7 shrink-0 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    done ? "bg-primary text-ink" : "bg-segment hover:brightness-125"
                  )}
                >
                  {done && <PixelIcon name="check" className="w-4" />}
                </button>
                <div className="min-w-0 flex-1 py-1 leading-tight">
                  <div className={cn("flex items-baseline justify-between gap-3", done && "text-muted-foreground")}>
                    <span className="min-w-0 truncate">{item.name}</span>
                    <span className={cn("shrink-0", !done && (item.type === "expense" ? "text-expense" : "text-income"))}>
                      {item.type === "expense" ? "−" : "+"}
                      {formatCurrency(item.amount)}
                    </span>
                  </div>
                  {item.status_tag && <p className={cn("text-xs", done ? "text-income" : "text-gold")}>{item.status_tag}</p>}
                </div>
                <div className="pt-1">
                  <RowMenu label={`Aksi untuk ${item.name}`}>
                    <DropdownMenuItem onClick={() => (done ? handleUnrealize(item) : openPay(item))}>
                      {done ? "Batalkan" : item.type === "expense" ? "Bayar" : "Terima"}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => openEditItemModal(item)}>Ubah</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setItemToDelete(item)} className="text-destructive focus:text-destructive">
                      Hapus
                    </DropdownMenuItem>
                  </RowMenu>
                </div>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => {
                setActiveCategory(catKey);
                setItemData({ ...itemData, type });
                setIsAddItemOpen(true);
              }}
              className="flex min-h-[36px] items-center gap-2.5 text-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center bg-segment leading-none">
                +
              </span>
              Tambah
            </button>
          </li>
        </ul>
      </section>
    );
  };

  const totalIncome = activeItems.filter((i:any) => i.type === 'income').reduce((s:number, i:any) => s + Number(i.amount), 0);
  const totalExpense = activeItems.filter((i:any) => i.type === 'expense').reduce((s:number, i:any) => s + Number(i.amount), 0);
  const sisa = totalIncome - totalExpense;
  const doneCount = activeItems.length - unpaidCount;
  const breakdown = [
    { key: "wajib", label: "Wajib" },
    { key: "tabungan", label: "Tabungan" },
    { key: "kebutuhan", label: "Pribadi" },
  ].map((g) => {
    const amount = activeItems.filter((i: any) => i.category === g.key).reduce((sum: number, i: any) => sum + Number(i.amount), 0);
    return { ...g, amount, percent: totalIncome > 0 ? Math.round((amount / totalIncome) * 100) : 0 };
  });

  const openNewTab = () => {
    setTabTitle("");
    setDuplicateFromId("none");
    setIsAddTabOpen(true);
  };

  const openDuplicateModal = () => {
    if (!activePlanner) return;
    setTabTitle(guessNextMonthTitle(activePlanner.title));
    setDuplicateFromId(activeTab);
    setIsAddTabOpen(true);
  };

  const donePercent = activeItems.length ? (doneCount / activeItems.length) * 100 : 0;

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="Rencana" description="Ketuk kotaknya kalau sudah dibayar, nanti langsung tercatat." />

      {!activePlanner ? (
        <EmptyState className="flex-1" titleKey="planner.empty.title" descriptionKey="planner.empty.description" actionKey="planner.empty.action" onAction={openNewTab} />
      ) : (
        <>
          <div className="mt-5 flex gap-2">
            <PillTabs
              className="min-w-0"
              label="Rencana"
              value={activeTab}
              onChange={setActiveTab}
              options={initialPlanners.map((p: any) => ({ value: p.id, label: p.title }))}
            />
            <button
              type="button"
              onClick={openNewTab}
              aria-label="Bulan baru"
              className="h-10 shrink-0 bg-segment px-3.5 font-pixel text-[10px] leading-none text-signal hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              +
            </button>
          </div>

          <div className="mt-6 grid gap-x-10 gap-y-7 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
            <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-1">
              <Panel hero tone="green" label={activePlanner.title} right={`${doneCount}/${activeItems.length} beres`}>
                <HpBar size="lg" percent={donePercent} label={`${doneCount} dari ${activeItems.length} beres`} className="mt-2.5" />
                <div className="mt-2">
                  <LogRow className="py-0.5" name="Masuk" value={`+${formatCurrency(totalIncome)}`} valueClassName="text-income" />
                  <LogRow className="py-0.5" name="Keluar" value={`−${formatCurrency(totalExpense)}`} valueClassName="text-expense" />
                  <LogRow
                    className="py-0.5"
                    name="Sisa rencana"
                    value={`${sisa < 0 ? "−" : ""}${formatCurrency(Math.abs(sisa))}`}
                    valueClassName={sisa < 0 ? "text-expense" : "text-gold"}
                  />
                </div>
              </Panel>

              <MascotBubble
                mood={sisa < 0 ? "worried" : unpaidCount === 0 && activeItems.length > 0 ? "celebrate" : "happy"}
                lines={[
                  sisa < 0
                    ? `Rencananya kelebihan ${formatCurrency(-sisa)} dari pemasukan. Kurangi dulu, ya.`
                    : unpaidCount === 0 && activeItems.length > 0
                      ? "Semua beres bulan ini. Mantap!"
                      : `${unpaidCount} item belum beres.`,
                  "Rencanakan dulu, baru belanja.",
                ]}
              />

              {totalIncome > 0 && (
                <section className="hidden flex-col gap-3.5 lg:flex">
                  <PixelLabel tone="yellow">Porsi dari pemasukan</PixelLabel>
                  {breakdown.map((g) => (
                    <HpRow key={g.key} name={g.label} value={`${g.percent}%`} percent={g.percent} tone="sky" barLabel={`${g.label} ${g.percent} persen`} />
                  ))}
                </section>
              )}
            </div>

            <div className="grid min-w-0 gap-x-10 gap-y-7 lg:col-start-1 lg:row-start-1 2xl:grid-cols-2">
              {renderGroup("Pemasukan", "income", "income", "green")}
              {renderGroup("Wajib dulu", "wajib", "expense", "pink")}
              {renderGroup("Tabungan & investasi", "tabungan", "expense", "sky")}
              {renderGroup("Kebutuhan pribadi", "kebutuhan", "expense", "yellow")}
            </div>
          </div>

          <div className="mt-auto grid grid-cols-2 gap-2.5 pt-8 lg:flex">
            {unpaidCount > 0 && (
              <Button variant="yellow" className="col-span-2" onClick={openCarryOverModal}>
                Bawa {unpaidCount} item ke bulan depan
              </Button>
            )}
            <Button variant="secondary" onClick={openDuplicateModal}>
              Duplikat
            </Button>
            <Button variant="secondary" onClick={openEditModal}>
              Ubah nama
            </Button>
            <Button variant="destructive" className="col-span-2" onClick={handleDeleteTab}>
              Hapus bulan ini
            </Button>
          </div>
        </>
      )}

      {/* MODAL EDIT ITEM */}
      <Dialog open={isEditItemOpen} onOpenChange={setIsEditItemOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah item</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditItemSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Nama Item</Label>
              <Input required value={itemData.name} onChange={e => setItemData({...itemData, name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Jumlah</Label>
              <Input type="number" required value={itemData.amount} onChange={e => setItemData({...itemData, amount: e.target.value})} />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>Simpan</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* ALERT DIALOG DELETE PLANNER */}
      <AlertDialog open={isDeletePlannerOpen} onOpenChange={setIsDeletePlannerOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Bulan Ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus bulan ini dan seluruh isinya? Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteTab}>Hapus Permanen</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* MODAL ADD TAB */}
      <Dialog open={isAddTabOpen} onOpenChange={setIsAddTabOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat Rencana Baru</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddTab} className="space-y-4">
            <div className="space-y-2">
              <Label>Nama Bulan / Rencana</Label>
              <Input placeholder="Contoh: Oktober 2026" required value={tabTitle} onChange={e => setTabTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Duplikat Item Dari</Label>
              <Select value={duplicateFromId} onValueChange={setDuplicateFromId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih rencana..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Mulai Kosong</SelectItem>
                  {initialPlanners.map((p: any) => (
                    <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-sm normal-case text-muted-foreground">Item akan disalin, namun status “Lunas” akan direset.</p>
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>Simpan</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL LANJUTKAN KE BULAN BERIKUTNYA */}
      <Dialog open={isCarryOverOpen} onOpenChange={setIsCarryOverOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Lanjutkan ke Bulan Berikutnya</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCarryOver} className="space-y-4">
            <p className="text-sm normal-case text-muted-foreground">
              {unpaidCount > 0
                ? `${unpaidCount} item yang belum lunas akan dibawa ke rencana baru ini. Item yang sudah lunas tidak akan ikut.`
                : "Semua item bulan ini sudah lunas, rencana baru akan dibuat kosong."}
            </p>
            <div className="space-y-2">
              <Label>Nama Bulan Baru</Label>
              <Input
                required
                value={carryOverTitle}
                onChange={(e) => setCarryOverTitle(e.target.value)}
               
              />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Memproses..." : "Lanjutkan"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL EDIT TAB */}
      <Dialog open={isEditTabOpen} onOpenChange={setIsEditTabOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah Nama Rencana</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditTab} className="space-y-4">
            <div className="space-y-2">
              <Label>Nama Bulan / Rencana</Label>
              <Input placeholder="Contoh: Oktober 2026" required value={editTabTitle} onChange={e => setEditTabTitle(e.target.value)} />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>Simpan</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL ADD ITEM */}
      <Dialog open={isAddItemOpen} onOpenChange={setIsAddItemOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Item ke Rencana</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddItem} className="space-y-4">
            <div className="space-y-2">
              <Label>Nama Item</Label>
              <Input placeholder="Contoh: Uang Dapur" required value={itemData.name} onChange={e => setItemData({...itemData, name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Jumlah</Label>
              <Input type="number" required value={itemData.amount} onChange={e => setItemData({...itemData, amount: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Label / Tag (Opsional)</Label>
              <Input placeholder="Contoh: skip!, lunas, terbatas" value={itemData.tag} onChange={e => setItemData({...itemData, tag: e.target.value})} />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>Tambah</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 1-CLICK PAY */}
      <Dialog open={isPayOpen} onOpenChange={setIsPayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedItem?.type === "income" ? "Terima uang" : "Bayar item"}</DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <form onSubmit={handlePay} className="space-y-4">
              <LogRow
                name={selectedItem.name}
                value={`${selectedItem.type === "expense" ? "−" : "+"}${formatCurrency(selectedItem.amount)}`}
                valueClassName={selectedItem.type === "expense" ? "text-expense" : "text-income"}
              />

              <div className="space-y-2">
                <Label>Dompet</Label>
                <Select required onValueChange={v => setPayData({...payData, accountId: v})}>
                  <SelectTrigger><SelectValue placeholder="Pilih dompet" /></SelectTrigger>
                  <SelectContent>
                    {accounts.map((a:any) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {selectedItem.type === 'expense' && (
                <div className="space-y-2">
                  <Label>Catat sebagai</Label>
                  <PillTabs
                    stretch
                    label="Realisasikan sebagai"
                    value={payAsTransfer ? "transfer" : "expense"}
                    onChange={(value) => setPayAsTransfer(value === "transfer")}
                    options={[
                      { value: "expense", label: "Pengeluaran" },
                      { value: "transfer", label: "Transfer" },
                    ]}
                  />
                  <p className="text-sm normal-case text-muted-foreground">
                    Pilih Transfer kalau ini sebenarnya cuma pindah uang ke dompet lain milikmu sendiri (mis. tarik tunai, top up e-wallet), bukan pengeluaran sungguhan.
                  </p>
                </div>
              )}

              {payAsTransfer ? (
                <div className="space-y-2">
                  <Label>Ke dompet</Label>
                  <Select required onValueChange={v => setPayData({...payData, toAccountId: v})}>
                    <SelectTrigger><SelectValue placeholder="Pilih dompet tujuan" /></SelectTrigger>
                    <SelectContent>
                      {accounts.filter((a: any) => a.id !== payData.accountId).map((a:any) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Kategori</Label>
                  <Select required onValueChange={v => setPayData({...payData, categoryId: v})}>
                    <SelectTrigger><SelectValue placeholder="Pilih Kategori" /></SelectTrigger>
                    <SelectContent>
                      {categories.filter((c:any) => c.type === selectedItem.type).map((c:any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <DialogFooter>
                <Button type="button" variant="secondary" onClick={() => setIsPayOpen(false)}>Batal</Button>
                <Button type="submit" disabled={isSubmitting}>
                  Catat
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL HAPUS ITEM */}
      <Dialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Konfirmasi Hapus</DialogTitle>
          </DialogHeader>
          <div>
            <p className="normal-case">Apakah Anda yakin ingin menghapus “{itemToDelete?.name}”?</p>
            <p className="mt-2 text-sm normal-case text-destructive">Tindakan ini tidak dapat dibatalkan.</p>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setItemToDelete(null)}>Batal</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={isSubmitting}>
              Ya, Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
