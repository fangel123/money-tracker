import { describe, expect, it } from "vitest";
import { checkSpending } from "./spending-check";

// Contoh dari sketsa: 30 hari, hari ke-20, sisa uang 1.100.000, jatah 100.000
const now = new Date(2026, 10, 20);
const tx = (type: "income" | "expense", amount: number, date: string) => ({ type, amount, date, note: null });
const base = [tx("income", 3_000_000, "2026-11-01"), tx("expense", 1_900_000, "2026-11-10")];

describe("checkSpending", () => {
  it("belanja yang muat: jatah besok tetap", () => {
    const r = checkSpending(base, null, 20_000, now);
    expect(r.before).toMatchObject({ jatah: 100_000, sisa: 100_000, percent: 100, broken: false });
    expect(r.after).toMatchObject({ sisa: 80_000, percent: 80, broken: false });
    expect(r.tomorrow).toEqual({ before: 100_000, after: 100_000, days: 10 });
    expect(r.moneyLeft).toBe(1_080_000);
  });

  it("belanja yang bikin jebol: sisanya dibagi mulai besok", () => {
    const r = checkSpending(base, null, 350_000, now);
    expect(r.after).toMatchObject({ sisa: -250_000, broken: true });
    expect(r.tomorrow).toEqual({ before: 100_000, after: 75_000, days: 10 });
    expect(r.moneyLeft).toBe(750_000);
  });

  it("pas menghabiskan jatah tidak dihitung jebol", () => {
    const r = checkSpending(base, null, 100_000, now);
    expect(r.after).toMatchObject({ sisa: 0, percent: 0, broken: false });
    expect(r.tomorrow?.after).toBe(100_000);
  });

  it("menghitung jajan yang sudah tercatat hari ini", () => {
    const r = checkSpending([...base, tx("expense", 60_000, "2026-11-20")], null, 50_000, now);
    expect(r.before.sisa).toBe(40_000);
    expect(r.after).toMatchObject({ sisa: -10_000, broken: true });
    expect(r.tomorrow?.after).toBe(99_000);
  });

  it("melebihi seluruh uang siklus: jatah besok 0, bukan minus", () => {
    const r = checkSpending(base, null, 2_000_000, now);
    expect(r.tomorrow?.after).toBe(0);
    expect(r.moneyLeft).toBe(-900_000);
  });

  it("hari terakhir siklus tidak punya jatah besok", () => {
    expect(checkSpending(base, null, 20_000, new Date(2026, 10, 30)).tomorrow).toBeNull();
  });

  it("tanpa pemasukan: jatah 0 dan langsung jebol", () => {
    const r = checkSpending([], null, 20_000, now);
    expect(r.before).toMatchObject({ jatah: 0, sisa: 0, broken: false });
    expect(r.after.broken).toBe(true);
    expect(r.tomorrow?.after).toBe(0);
  });
});
