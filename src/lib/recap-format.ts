import { formatCurrency, formatDate } from "@/lib/utils";

/** Penulisan angka, bulan ("2026-12"), dan tanggal ("2026-12-12") di rekap. */
export function recapFormat(locale: "id" | "en") {
  const intl = locale === "id" ? "id-ID" : "en-US";
  const monthDate = (month: string, shift = 0) => new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + shift, 1);
  const date = (day: string) => new Date(`${day}T00:00:00`);
  return {
    money: (amount: number) => formatCurrency(amount, "IDR", intl),
    /** shift 1 = bulan berikutnya. */
    month: (month: string, shift = 0) => formatDate(monthDate(month, shift), intl, { month: "long" }),
    monthShort: (month: string) => formatDate(monthDate(month), intl, { month: "short" }),
    day: (day: string) => formatDate(date(day), intl, { day: "numeric", month: "short" }),
    dayWithName: (day: string) => formatDate(date(day), intl, { weekday: "long", day: "numeric", month: "short" }),
    /** 0 = Minggu. */
    weekday: (index: number) => formatDate(new Date(2026, 0, 4 + index), intl, { weekday: "long" }),
  };
}
