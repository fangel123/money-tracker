import { levelFromXp, xpToNextLevel } from "./quest";

/** Kostum Koin dan level yang membukanya. Pilihan disimpan di auth user_metadata, tanpa migrasi. */
export const COSTUMES = [
  { id: "plain", level: 1 },
  { id: "cap", level: 3 },
  { id: "glasses", level: 5 },
  { id: "scarf", level: 8 },
  { id: "caping", level: 12 },
  { id: "crown", level: 16 },
] as const;

export type Costume = (typeof COSTUMES)[number];
export type CostumeId = Costume["id"];

export function isCostumeId(value: unknown): value is CostumeId {
  return COSTUMES.some((c) => c.id === value);
}

export function readCostume(metadata: Record<string, unknown> | null | undefined): CostumeId {
  const raw = metadata?.costume;
  return isCostumeId(raw) ? raw : "plain";
}

/** Level terakhir yang kostumnya sudah diumumkan; null = belum pernah dicatat. */
export function readSeenLevel(metadata: Record<string, unknown> | null | undefined): number | null {
  const raw = metadata?.costume_level;
  return typeof raw === "number" && Number.isInteger(raw) && raw >= 1 ? raw : null;
}

export function isUnlocked(id: CostumeId, level: number) {
  return COSTUMES.some((c) => c.id === id && c.level <= level);
}

/** Kostum tertinggi yang terbuka di antara dua level; null kalau tidak ada yang baru. */
export function newCostume(seenLevel: number, level: number): Costume | null {
  return [...COSTUMES].reverse().find((c) => c.level > seenLevel && c.level <= level) ?? null;
}

/** Total XP untuk sampai di awal sebuah level. */
export function xpForLevel(level: number) {
  let xp = 0;
  for (let l = 1; l < level; l++) xp += xpToNextLevel(l);
  return xp;
}

/** Kemajuan dari kostum terakhir yang terbuka ke kostum berikutnya; null kalau semuanya sudah terbuka. */
export function costumeProgress(xp: number) {
  const { level } = levelFromXp(xp);
  const next = COSTUMES.find((c) => c.level > level);
  if (!next) return null;
  const from = xpForLevel([...COSTUMES].reverse().find((c) => c.level <= level)?.level ?? 1);
  const to = xpForLevel(next.level);
  return { next, xpLeft: to - xp, percent: Math.floor(((xp - from) / (to - from)) * 100) };
}
