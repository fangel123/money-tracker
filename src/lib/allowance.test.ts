import { describe, expect, it } from "vitest";
import { dailyAllowance } from "./allowance";

// 30 hari, hari ke-20 (sisa 11 hari termasuk hari ini), sisa uang 1.100.000 -> jatah 100.000
const now = new Date(2026, 10, 20);
const tx = (type: "income" | "expense", amount: number, date: string, note: string | null = null) => ({ type, amount, date, note });
const base = [tx("income", 3_000_000, "2026-11-01", "Gaji"), tx("expense", 1_900_000, "2026-11-10", "Kos")];

describe("dailyAllowance dan uang yang cuma lewat", () => {
  it("patungan hari ini hanya memotong bagianku", () => {
    const a = dailyAllowance([...base, tx("expense", 40_000, "2026-11-20", "Makan malam"), tx("expense", 80_000, "2026-11-20", "(Talangan) Makan malam")], null, now);
    expect(a).toMatchObject({ jatah: 100_000, expenseToday: 40_000, sisa: 60_000, broken: false });
  });
  it("talangan di hari lain tidak mengecilkan jatah hari ini", () =>
    expect(dailyAllowance([...base, tx("expense", 550_000, "2026-11-12", "(Talangan) Tiket")], null, now).jatah).toBe(100_000));
  it("TERIMA tidak menaikkan jatah", () =>
    expect(dailyAllowance([...base, tx("income", 550_000, "2026-11-20", "(Piutang) Budi · Tiket")], null, now)).toMatchObject({ income: 3_000_000, jatah: 100_000 }));
  it("bayar utang tetap memotong jatah", () =>
    expect(dailyAllowance([...base, tx("expense", 30_000, "2026-11-20", "(Utang) Kakak")], null, now).sisa).toBe(70_000));
  it("pemasukan biasa yang menyebut piutang di tengah catatan tetap dihitung", () =>
    expect(dailyAllowance([...base, tx("income", 110_000, "2026-11-20", "Bonus tagih (Piutang) kantor")], null, now).jatah).toBe(110_000));
  it("pelunasan besar menjelang gajian tidak dikira gaji", () => {
    const incomes = [tx("income", 3_000_000, "2026-10-25", "Gaji")];
    const biasa = dailyAllowance(incomes, 25, now);
    const lunas = dailyAllowance([...incomes, tx("income", 5_000_000, "2026-11-20", "(Piutang) Budi")], 25, now);
    expect(lunas.cycle).toEqual(biasa.cycle);
    expect(lunas.jatah).toBe(biasa.jatah);
  });
});
