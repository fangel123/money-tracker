"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { cn, formatCurrency } from "@/lib/utils";
import { toDateStr } from "@/lib/payday";
import { useRefreshData } from "@/hooks/use-refresh-data";
import { createTransaction } from "@/app/[locale]/(app)/transactions/actions";
import { saveFavorites } from "@/app/[locale]/(app)/dashboard/actions";
import { celebrateKoin } from "@/components/common/LiveMascot";
import { PixelLabel } from "@/components/common/Panel";
import { PixelIcon } from "@/components/common/pixel";
import {
  frequentEntries,
  parseQuickEntry,
  type QuickAccount,
  type QuickCategory,
  type QuickDraft,
  type QuickFavorite,
  type QuickHistory,
} from "@/lib/quick-add";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface QuickAddProps {
  accounts: QuickAccount[];
  categories: QuickCategory[];
  history: QuickHistory[];
  initialFavorites: QuickFavorite[];
  className?: string;
}

const MAX_FAVORITES = 8;
const DISMISSED_KEY = "koin-dismissed-suggestions";
/** Kunci yang sama dengan id saran di frequentEntries. */
const suggestionKey = (f: Pick<QuickFavorite, "type" | "note" | "amount" | "accountId">) =>
  `${f.type}|${f.note.trim().toLowerCase()}|${f.amount}|${f.accountId}`;
const chip = "inline-flex h-9 min-w-0 items-center gap-2 bg-segment px-2.5 text-sm leading-none hover:brightness-110";
const iconButton = "flex h-9 w-9 shrink-0 items-center justify-center bg-segment hover:brightness-110";

/**
 * Kolom perintah di Dashboard: ketik "angkot 7rb tunai", tekan ENTER, tercatat.
 * Saat kolomnya aktif, di atasnya terbuka panel: pratinjau yang bisa diubah, atau favorit & saran sekali tap.
 */
export function QuickAdd({ accounts, categories, history, initialFavorites, className }: QuickAddProps) {
  const refreshData = useRefreshData();
  const [text, setText] = useState("");
  const [override, setOverride] = useState<Partial<QuickDraft>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<QuickFavorite[]>(initialFavorites);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Dari pintasan ikon aplikasi (PWA): /dashboard?quick=1 → langsung fokus ke kolom perintah
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("quick") === "1") inputRef.current?.focus();
  }, []);

  // Tutup panel kalau mengetuk di luar (menu pilihan kategori/akun ada di portal, jadi dikecualikan) atau menekan Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element;
      if (!rootRef.current?.contains(target) && !target.closest("[data-radix-popper-content-wrapper]")) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Saran yang disembunyikan (termasuk favorit yang dihapus) — supaya tidak langsung muncul lagi sebagai saran
  const [dismissed, setDismissed] = useState<string[]>([]);
  useEffect(() => {
    try {
      setDismissed(JSON.parse(localStorage.getItem(DISMISSED_KEY) || "[]"));
    } catch {
      setDismissed([]);
    }
  }, []);
  const dismiss = (key: string) => {
    const next = [...new Set([...dismissed, key])].slice(-50);
    setDismissed(next);
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    } catch {
      // abaikan storage diblokir
    }
  };

  const parsed = useMemo(() => parseQuickEntry(text, { accounts, categories, history }), [text, accounts, categories, history]);
  const draft = parsed ? { ...parsed, ...override } : null;
  const suggestions = useMemo(
    () => frequentEntries(history, favorites, 8).filter((s) => !dismissed.includes(s.id)).slice(0, Math.max(0, 4 - favorites.length)),
    [history, favorites, dismissed]
  );

  const accountName = (id: string | null) => accounts.find((a) => a.id === id)?.name ?? "Pilih dompet";
  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? "Pilih kategori";

  const save = async (entry: { type: "income" | "expense"; amount: number; note: string; accountId: string | null; categoryId: string | null }, key: string) => {
    if (!entry.amount) {
      toast.error("Tulis jumlahnya, misal 7rb atau 25.000");
      return false;
    }
    if (!entry.accountId || !entry.categoryId) {
      toast.error("Pilih dompet dan kategori dulu");
      return false;
    }
    setSaving(key);
    const result = await createTransaction({
      type: entry.type,
      amount: entry.amount,
      note: entry.note,
      account_id: entry.accountId,
      category_id: entry.categoryId,
      date: toDateStr(new Date()),
      is_recurring: false,
    });
    setSaving(null);
    if (!result.success) {
      toast.error(result.error || "Gagal menyimpan");
      return false;
    }
    toast.success(`Tercatat: ${entry.note || categoryName(entry.categoryId)} ${formatCurrency(entry.amount)}`);
    celebrateKoin();
    refreshData();
    return true;
  };

  const persistFavorites = async (next: QuickFavorite[]) => {
    const previous = favorites;
    setFavorites(next);
    const result = await saveFavorites(next);
    if (!result.success) {
      setFavorites(previous);
      toast.error("Gagal menyimpan favorit");
    }
  };

  const addFavorite = (f: Omit<QuickFavorite, "id">) => {
    if (favorites.length >= MAX_FAVORITES) return toast.error(`Maksimal ${MAX_FAVORITES} favorit`);
    persistFavorites([...favorites, { ...f, id: crypto.randomUUID() }]);
    toast.success("Ditambahkan ke favorit");
  };

  const submit = async (alsoFavorite = false) => {
    if (!draft) {
      inputRef.current?.focus();
      return;
    }
    const ok = await save(draft, "draft");
    if (!ok) return;
    if (alsoFavorite && draft.accountId && draft.categoryId) {
      addFavorite({ type: draft.type, amount: draft.amount, note: draft.note, accountId: draft.accountId, categoryId: draft.categoryId });
    }
    setText("");
    setOverride({});
    setOpen(false);
  };

  const ofType = categories.filter((c) => c.type === (draft?.type ?? "expense"));

  const entries = [
    ...favorites.map((f) => ({ ...f, favorite: true })),
    ...suggestions.map((f) => ({ ...f, favorite: false })),
  ];

  return (
    <section ref={rootRef} className={className}>
      {open && (
        <div className="mb-5 max-h-[50vh] overflow-y-auto bg-card p-3.5 shadow-frame">
          {draft ? (
            <div aria-live="polite">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate">&gt; {draft.note || categoryName(draft.categoryId)}</span>
                <span className={cn("shrink-0", draft.type === "income" ? "text-income" : "text-expense")}>
                  {draft.amount ? `${draft.type === "income" ? "+" : "−"}${formatCurrency(draft.amount)}` : "Jumlah?"}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setOverride((o) => ({ ...o, type: draft.type === "income" ? "expense" : "income", categoryId: null }))}
                  className={cn(chip, "text-ink", draft.type === "income" ? "bg-cartoon-lime" : "bg-cartoon-pink")}
                  title="Ganti jenis"
                >
                  {draft.type === "income" ? "Masuk" : "Keluar"}
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger className={chip}>
                    <span className="truncate">{categoryName(draft.categoryId)}</span> <PixelIcon name="down" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
                    {ofType.map((c) => (
                      <DropdownMenuItem key={c.id} onClick={() => setOverride((o) => ({ ...o, categoryId: c.id }))}>
                        {c.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTrigger className={chip}>
                    <span className="truncate">{accountName(draft.accountId)}</span> <PixelIcon name="down" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
                    {accounts.map((a) => (
                      <DropdownMenuItem key={a.id} onClick={() => setOverride((o) => ({ ...o, accountId: a.id }))}>
                        {a.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <button type="button" onClick={() => submit(true)} disabled={!draft.amount || saving === "draft"} className={cn(chip, "text-gold disabled:opacity-50")}>
                  <PixelIcon name="star" className="w-3.5" /> Simpan + favorit
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <PixelLabel tone="yellow">Sekali tap</PixelLabel>
                <Link href="/transactions/new" className="text-sm text-signal">
                  Form lengkap &gt;
                </Link>
              </div>
              {entries.length === 0 && (
                <p className="mt-1.5 text-sm normal-case text-muted-foreground">Contoh: angkot 7rb tunai, kopi 14rb gopay, +gaji 3jt bca</p>
              )}
              <ul className="mt-2 space-y-2">
                {entries.map((f) => (
                  <li key={f.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving === f.id}
                      onClick={async () => {
                        if (await save(f, f.id)) setOpen(false);
                      }}
                      className="flex h-9 min-w-0 flex-1 items-center justify-between gap-3 bg-segment px-2.5 leading-none hover:brightness-110 disabled:opacity-50"
                      title="Catat sekarang"
                    >
                      <span className="min-w-0 truncate">{f.note}</span>
                      <span className={cn("shrink-0", f.type === "income" ? "text-income" : "text-expense")}>
                        {f.type === "income" ? "+" : "−"}
                        {formatCurrency(f.amount)}
                      </span>
                    </button>
                    {f.favorite ? (
                      <button
                        type="button"
                        onClick={() => {
                          dismiss(suggestionKey(f));
                          persistFavorites(favorites.filter((x) => x.id !== f.id));
                          toast.success("Dihapus dari favorit");
                        }}
                        className={cn(iconButton, "text-gold")}
                        aria-label={`Hapus favorit ${f.note}`}
                        title="Hapus dari favorit"
                      >
                        <PixelIcon name="star" className="w-4" />
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => addFavorite({ type: f.type, amount: f.amount, note: f.note, accountId: f.accountId, categoryId: f.categoryId })}
                          className={cn(iconButton, "text-muted-foreground")}
                          aria-label={`Jadikan favorit: ${f.note}`}
                          title="Jadikan favorit"
                        >
                          <PixelIcon name="star" className="w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => dismiss(f.id)}
                          className={cn(iconButton, "text-muted-foreground")}
                          aria-label={`Sembunyikan saran: ${f.note}`}
                          title="Sembunyikan saran"
                        >
                          <PixelIcon name="close" className="w-3" />
                        </button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-center gap-2.5"
      >
        <label className="sr-only" htmlFor="quick-add">
          Catat cepat
        </label>
        <div className="terminal-field flex h-[46px] min-w-0 flex-1 items-center px-2.5 text-lg leading-none">
          <span aria-hidden="true" className="text-cartoon-sky">
            &gt;
          </span>
          <input
            ref={inputRef}
            id="quick-add"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setOverride({});
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder="angkot 7rb tunai"
            autoComplete="off"
            className="peer h-full min-w-0 flex-1 bg-transparent pl-1.5 text-cream outline-none placeholder:text-cream/45"
          />
          {!text && <span aria-hidden="true" className="h-5 w-2.5 shrink-0 bg-cartoon-sky peer-focus:hidden motion-safe:animate-koin-cursor" />}
        </div>
        <Button type="submit" disabled={saving === "draft"} className="shrink-0 px-3">
          Enter
        </Button>
      </form>
    </section>
  );
}
