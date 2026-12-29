import { describe, expect, it } from "vitest";
import { budgetSpent, expensesFrom } from "./budget-spent";
import { computeReminders } from "./reminders";

const now = new Date(2026, 10, 20); // Jumat
const makan = { category_id: "makan", period: "monthly" as const, start_date: "2026-01-01" };
const tx = (amount: number, date: string, note: string | null = null, category_id = "makan") => ({ category_id, amount, date, note });

describe("budgetSpent", () => {
  it("menjumlahkan jajan kategorinya di periode berjalan saja", () =>
    expect(budgetSpent(makan, [tx(20_000, "2026-11-01"), tx(30_000, "2026-11-20"), tx(99_000, "2026-10-31"), tx(99_000, "2026-12-01"), tx(99_000, "2026-11-20", null, "transport")], now)).toBe(50_000));
  it("periode mingguan mulai Senin", () =>
    expect(budgetSpent({ ...makan, period: "weekly" }, [tx(10_000, "2026-11-15"), tx(20_000, "2026-11-16")], now)).toBe(20_000));
  it("talangan teman tidak merusak perisai", () =>
    expect(budgetSpent(makan, [tx(20_000, "2026-11-20", "Makan malam"), tx(900_000, "2026-11-20", "(Talangan) Tiket")], now)).toBe(20_000));
  it("bayar utang tetap dihitung", () => expect(budgetSpent(makan, [tx(30_000, "2026-11-20", "(Utang) Kakak")], now)).toBe(30_000));
  it("belanja sebelum tanggal mulainya tidak dihitung", () =>
    expect(budgetSpent({ ...makan, start_date: "2026-11-15" }, [tx(90_000, "2026-11-14"), tx(20_000, "2026-11-15")], now)).toBe(20_000));
});

describe("pengingat budget", () => {
  const remind = (note: string) =>
    computeReminders({
      budgets: [{ ...makan, id: "b1", amount: 300_000, alert_threshold: 0.8, category: { name: "Makan" } }],
      expenses: [tx(900_000, "2026-11-20", note)],
      debts: [],
      prefs: { budget: true, debt: true },
      now,
    });
  it("muncul untuk jajan sendiri", () => expect(remind("Pesta")[0]?.title).toBe("Budget Makan lewat batas"));
  it("tidak muncul karena talangan", () => expect(remind("(Talangan) Tiket")).toEqual([]));
});

describe("expensesFrom: pengeluaran yang perlu diambil dari database", () => {
  it("biasanya sejak 1 Januari, supaya budget tahunan lengkap", () => expect(expensesFrom(now)).toBe("2026-01-01"));
  it("di pekan pergantian tahun, sejak Senin tahun lalu", () => {
    expect(expensesFrom(new Date(2027, 0, 1))).toBe("2026-12-28");
    expect(expensesFrom(new Date(2027, 0, 3))).toBe("2026-12-28");
  });
  it("mulai pekan berikutnya kembali ke 1 Januari", () => expect(expensesFrom(new Date(2027, 0, 4))).toBe("2027-01-01"));
  it("jajan Desember ikut budget mingguan, tapi tidak ikut bulanan dan tahunan", () => {
    const rows = [tx(50_000, "2026-12-30"), tx(20_000, "2027-01-01")];
    const spent = (period: "weekly" | "monthly" | "yearly") => budgetSpent({ ...makan, period }, rows, new Date(2027, 0, 2));
    expect([spent("weekly"), spent("monthly"), spent("yearly")]).toEqual([70_000, 20_000, 20_000]);
  });
});
