import { daysBetween, isDateStr, localNow, toDateStr } from "./payday";

/**
 * Daftar tahan: barang yang ditahan dari Cek Dulu, ditanyakan lagi setelah tiga hari. Disimpan di auth
 * user_metadata.held tanpa migrasi. Metadata ikut di cookie sesi, jadi daftarnya sengaja pendek.
 */
export const HOLD_DAYS = 3;
export const MAX_HELD = 10;
export const MAX_HELD_NAME = 40;

export interface HeldItem {
  id: string;
  name: string;
  amount: number;
  /** Tanggal mulai ditahan. */
  since: string;
}

export interface HeldList {
  items: HeldItem[];
  /** Berapa barang yang akhirnya dilupakan, dan total harganya. */
  count: number;
  total: number;
}

export type HeldOutcome = "forgotten" | "bought" | "removed";

const isPositive = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;

function isHeldItem(value: unknown): value is HeldItem {
  if (!value || typeof value !== "object") return false;
  const { id, name, amount, since } = value as Record<string, unknown>;
  return typeof id === "string" && typeof name === "string" && isPositive(amount) && isDateStr(since);
}

export function readHeld(metadata: Record<string, unknown> | null | undefined): HeldList {
  const raw = (metadata?.held ?? {}) as Record<string, unknown>;
  return {
    items: Array.isArray(raw.items) ? raw.items.filter(isHeldItem).slice(0, MAX_HELD) : [],
    count: isPositive(raw.count) ? raw.count : 0,
    total: isPositive(raw.total) ? raw.total : 0,
  };
}

/** Hari menunggu yang tersisa; 0 = sudah waktunya ditanya. */
export function heldDaysLeft(item: Pick<HeldItem, "since">, now: Date = localNow()) {
  return Math.min(HOLD_DAYS, Math.max(0, HOLD_DAYS - daysBetween(item.since, toDateStr(now))));
}

/** Yang sudah waktunya dan yang masih ditunggu, masing-masing dari yang paling lama ditahan. */
export function sortHeld(items: HeldItem[], now: Date = localNow()) {
  const sorted = [...items].sort((a, b) => a.since.localeCompare(b.since));
  return {
    due: sorted.filter((i) => heldDaysLeft(i, now) === 0),
    waiting: sorted.filter((i) => heldDaysLeft(i, now) > 0),
  };
}

/** `replaceId` = barang yang ditahan ulang, tunggunya mulai dari awal. null kalau daftarnya penuh. */
export function addHeld(list: HeldList, item: HeldItem, replaceId?: string): HeldList | null {
  const items = list.items.filter((i) => i.id !== replaceId);
  return items.length >= MAX_HELD ? null : { ...list, items: [...items, item] };
}

/** Keluarkan dari daftar. Hanya yang dilupakan yang dihitung sebagai uang yang tidak jadi keluar. */
export function settleHeld(list: HeldList, id: string, outcome: HeldOutcome): HeldList {
  const item = list.items.find((i) => i.id === id);
  if (!item) return list;
  const items = list.items.filter((i) => i.id !== id);
  return outcome === "forgotten" ? { items, count: list.count + 1, total: list.total + item.amount } : { ...list, items };
}

/** Tulisan untuk kolom Cek Dulu. Angka pertama dibaca sebagai harga, jadi nama yang berangka ditaruh di belakang. */
export function heldText({ name, amount }: Pick<HeldItem, "name" | "amount">) {
  const price = amount.toLocaleString("id-ID");
  return /\d/.test(name) ? `${price} ${name}` : `${name} ${price}`;
}

export function heldHref(item: HeldItem) {
  return `/check?${new URLSearchParams({ q: heldText(item), held: item.id })}`;
}
