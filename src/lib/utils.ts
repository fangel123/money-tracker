import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import { localNow } from "@/lib/payday";

// Nama bayangan khusus dari tailwind.config.ts, supaya cn("shadow-frame", "shadow-none") saling menimpa
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      shadow: [
        { shadow: ["frame", "frame-sm", "hud", "field", "field-focus", "field-error", "press-green", "press-yellow", "press-pink", "press-dark"] },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Rupiah ditulis sebagai angka polos seperti skor game ("56.700"); mata uang lain tetap dengan simbolnya. */
export function formatCurrency(
  amount: number,
  currency: string = "IDR",
  locale: string = "id-ID"
): string {
  if (currency === "IDR") return formatNumber(amount, locale);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(
  amount: number,
  locale: string = "id-ID",
  decimals: number = 0
): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function formatDate(
  date: Date | string,
  locale: string = "id-ID",
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  }
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, options).format(d);
}

export function formatDateTime(
  date: Date | string,
  locale: string = "id-ID"
): string {
  return formatDate(date, locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeTime(
  date: Date | string,
  locale: string = "id-ID"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Baru saja";
  if (diffMins < 60) return `${diffMins} menit yang lalu`;
  if (diffHours < 24) return `${diffHours} jam yang lalu`;
  if (diffDays < 7) return `${diffDays} hari yang lalu`;
  return formatDate(d, locale);
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/** Angka ringkas untuk tempat sempit: 57 rb, 1,2 jt. */
export function formatCompact(amount: number, locale: string = "id-ID"): string {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(amount);
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + "...";
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const DEFAULT_CATEGORIES = {
  income: [
    { name: "Gaji", icon: "briefcase", color: "#059669" },
    { name: "Freelance", icon: "laptop", color: "#0891b2" },
    { name: "Investasi", icon: "trending-up", color: "#0d9488" },
    { name: "Hadiah", icon: "gift", color: "#7c3aed" },
    { name: "Lainnya", icon: "plus-circle", color: "#64748b" },
  ],
  expense: [
    { name: "Makanan", icon: "utensils-crossed", color: "#ef4444" },
    { name: "Transport", icon: "car", color: "#f97316" },
    { name: "Belanja", icon: "shopping-bag", color: "#eab308" },
    { name: "Hiburan", icon: "gamepad-2", color: "#a855f7" },
    { name: "Kesehatan", icon: "heart-pulse", color: "#ec4899" },
    { name: "Pendidikan", icon: "graduation-cap", color: "#06b6d4" },
    { name: "Tagihan", icon: "file-text", color: "#6366f1" },
    { name: "Lainnya", icon: "more-horizontal", color: "#64748b" },
  ],
} as const;

export const ACCOUNT_TYPES = [
  { value: "cash", label: "Tunai", icon: "wallet", color: "#22c55e" },
  { value: "bank", label: "Bank", icon: "building-2", color: "#3b82f6" },
  { value: "ewallet", label: "E-Wallet", icon: "smartphone", color: "#8b5cf6" },
  { value: "credit_card", label: "Kartu Kredit", icon: "credit-card", color: "#f59e0b" },
  { value: "investment", label: "Investasi", icon: "trending-up", color: "#06b6d4" },
  { value: "other", label: "Lainnya", icon: "briefcase", color: "#64748b" },
] as const;

export const BUDGET_PERIODS = [
  { value: "weekly", label: "Mingguan", days: 7 },
  { value: "monthly", label: "Bulanan", days: 30 },
  { value: "yearly", label: "Tahunan", days: 365 },
] as const;

export const RECURRING_FREQUENCIES = [
  { value: "daily", label: "Harian" },
  { value: "weekly", label: "Mingguan" },
  { value: "monthly", label: "Bulanan" },
  { value: "yearly", label: "Tahunan" },
] as const;

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Menghitung rentang tanggal periode SAAT INI (mingguan/bulanan/tahunan)
 * relatif terhadap tanggal referensi (default: hari ini).
 * Dipakai untuk menghitung "spent" budget secara dinamis dari transaksi,
 * bukan dari kolom statis di database (kolom itu memang tidak ada).
 * Minggu dihitung Senin-Minggu. end bersifat eksklusif (pakai `<`, bukan `<=`).
 */
export function getPeriodRange(
  period: "weekly" | "monthly" | "yearly",
  reference: Date = localNow()
): { start: string; end: string } {
  if (period === "weekly") {
    const day = reference.getDay(); // 0 = Minggu, 1 = Senin, ...
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate() + diffToMonday);
    const nextMonday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
    return { start: toDateStr(monday), end: toDateStr(nextMonday) };
  }
  if (period === "yearly") {
    return {
      start: toDateStr(new Date(reference.getFullYear(), 0, 1)),
      end: toDateStr(new Date(reference.getFullYear() + 1, 0, 1)),
    };
  }
  // monthly (default)
  return {
    start: toDateStr(new Date(reference.getFullYear(), reference.getMonth(), 1)),
    end: toDateStr(new Date(reference.getFullYear(), reference.getMonth() + 1, 1)),
  };
}