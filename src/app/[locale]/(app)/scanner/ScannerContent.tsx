"use client";

import { useRefreshData } from "@/hooks/use-refresh-data";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRouter } from "@/i18n/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { formatCurrency } from "@/lib/utils";
import { localNow, toDateStr } from "@/lib/payday";
import { FormField, FormMessage } from "@/components/common/FormField";
import { LiveMascot } from "@/components/common/LiveMascot";
import { LogRow } from "@/components/common/LogRow";
import { Mascot } from "@/components/common/Mascot";
import { DialogBox } from "@/components/common/MascotBubble";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, PixelLabel } from "@/components/common/Panel";
import type { Account, Category } from "@/types/domain";
import { SCAN_PREFIX, type RecentScan } from "@/lib/scan";

interface ScanForm {
  note: string;
  date: string;
  amount: string;
  categoryId: string;
  accountId: string;
}

interface ScannerContentProps {
  userId: string;
  categories: Category[];
  accounts: Account[];
  recentScans: RecentScan[];
}

const today = () => toDateStr(localNow());

export function ScannerContent({ userId, categories, accounts, recentScans }: ScannerContentProps) {
  const router = useRouter();
  const refreshData = useRefreshData();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const expenseCategories = categories.filter((c) => c.type === "expense");

  const [image, setImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState<ScanForm | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setImage(null);
    setForm(null);
    setError(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = ev.target?.result as string;
      setImage(data);
      processImage(data);
    };
    reader.readAsDataURL(file);
  };

  const processImage = async (base64Image: string) => {
    setIsLoading(true);
    setError(null);
    setForm(null);

    try {
      const res = await fetch("/api/ai/scanner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64Image, categories: expenseCategories.map((c) => c.name) }),
      });
      if (!res.ok) throw new Error("Gagal membaca struk");

      const parsed: { amount?: number; note?: string; date?: string; category?: string } = await res.json();
      if (!parsed.amount) throw new Error("Nominal total tidak ditemukan di struk ini");

      const guessed = expenseCategories.find((c) => c.name.toLowerCase() === parsed.category?.toLowerCase());
      setForm({
        note: parsed.note || "Dari Scanner Struk",
        date: parsed.date && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) ? parsed.date : today(),
        amount: String(Math.round(parsed.amount)),
        categoryId: guessed?.id ?? expenseCategories[0]?.id ?? "",
        accountId: accounts[0]?.id ?? "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat memproses gambar.");
    } finally {
      setIsLoading(false);
    }
  };

  const saveTransaction = async () => {
    if (!form) return;
    const amount = Number(form.amount);
    if (!amount || amount <= 0) return setError("Total harus lebih dari 0");
    if (!form.accountId) return setError("Pilih dompet dulu");

    setIsSaving(true);
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: insertError } = await supabase.from("transactions").insert({
        user_id: userId,
        amount,
        type: "expense",
        category_id: form.categoryId || null,
        account_id: form.accountId,
        note: `${SCAN_PREFIX}${form.note.replace(/^\(Scan\)\s*/, "")}`,
        date: form.date,
      });
      if (insertError) throw insertError;

      router.push("/transactions");
      refreshData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan transaksi");
      setIsSaving(false);
    }
  };

  const update = (patch: Partial<ScanForm>) => setForm((f) => (f ? { ...f, ...patch } : f));

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="Scan struk" description="Foto struk jadi catatan." />

      <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
      <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} className="hidden" onChange={handleFileChange} />

      <div className="mt-5 grid gap-x-10 gap-y-7 lg:grid-cols-2 lg:items-start">
        {!image ? (
          <Panel hero tone="sky" label="Slot struk" right="JPG / PNG">
            <div className="flex flex-col items-center gap-5 px-2 py-8 text-center">
              <LiveMascot size={98} />
              <p className="max-w-xs normal-case text-muted-foreground">Koin membaca toko, tanggal, total, dan kategorinya. Kamu cek dulu sebelum disimpan.</p>
              <div className="flex w-full gap-2.5">
                <Button onClick={() => cameraInputRef.current?.click()} className="flex-1">
                  Kamera
                </Button>
                <Button onClick={() => fileInputRef.current?.click()} variant="secondary" className="flex-1">
                  Pilih file
                </Button>
              </div>
            </div>
          </Panel>
        ) : (
          <div className="relative flex aspect-[3/4] max-h-[560px] w-full items-center justify-center bg-ink shadow-hud">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL preview */}
            <img src={image} alt="Struk" className="max-h-full max-w-full object-contain" />
            {isLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-ink/80 px-6 text-cream">
                <Mascot size={70} motion="blink" className="motion-safe:animate-koin-hop" />
                <DialogBox>Sebentar, Koin lagi baca strukmu…</DialogBox>
              </div>
            )}
          </div>
        )}

        <div className="flex min-w-0 flex-col gap-7">
          {error && <FormMessage tone="error">{error}</FormMessage>}

          {form && (
            <Panel tone="green" label="Hasil bacaan Koin">
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FormField label="Toko / catatan" htmlFor="scan-note">
                  <Input id="scan-note" value={form.note} onChange={(e) => update({ note: e.target.value })} />
                </FormField>
                <FormField label="Total" htmlFor="scan-amount">
                  <Input id="scan-amount" type="number" inputMode="numeric" min="1" value={form.amount} onChange={(e) => update({ amount: e.target.value })} />
                </FormField>
                <FormField label="Tanggal" htmlFor="scan-date">
                  <Input id="scan-date" type="date" value={form.date} onChange={(e) => update({ date: e.target.value })} />
                </FormField>
                <FormField label="Kategori">
                  <Select value={form.categoryId} onValueChange={(v) => update({ categoryId: v })}>
                    <SelectTrigger aria-label="Kategori">
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      {expenseCategories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
                <FormField label="Dompet" className="sm:col-span-2">
                  <Select value={form.accountId} onValueChange={(v) => update({ accountId: v })}>
                    <SelectTrigger aria-label="Dompet">
                      <SelectValue placeholder="Pilih dompet" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              </div>
              <div className="mt-5 flex gap-2.5 pb-1">
                <Button variant="secondary" onClick={reset} disabled={isSaving}>
                  Ulang
                </Button>
                <Button className="flex-1" onClick={saveTransaction} disabled={isSaving}>
                  {isSaving ? "Menyimpan…" : "Simpan"}
                </Button>
              </div>
            </Panel>
          )}

          {image && !form && !isLoading && (
            <Button variant="secondary" onClick={reset}>
              Coba struk lain
            </Button>
          )}

          <section>
            <PixelLabel tone="sky">Scan sebelumnya</PixelLabel>
            <div className="mt-1.5">
              {recentScans.length === 0 && <p className="text-muted-foreground">&gt; Belum ada struk tersimpan</p>}
              {recentScans.map((scan) => (
                <LogRow
                  key={scan.id}
                  name={(scan.note || "").replace(SCAN_PREFIX, "") || "Struk"}
                  detail={[new Date(scan.date).toLocaleDateString("id-ID", { day: "numeric", month: "short" }), scan.category?.name].filter(Boolean).join(" · ")}
                  value={`−${formatCurrency(Number(scan.amount))}`}
                  valueClassName="text-expense"
                />
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
