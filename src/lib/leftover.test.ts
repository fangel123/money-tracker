import { describe, expect, it } from "vitest";
import { allowanceAfterSaving, depositAmount, readLeftoverSeen, suggestDeposit, yesterdayLeftover } from "./leftover";

// 30 hari, hari ke-20. Sebelum kemarin tersisa 1.200.000 untuk 12 hari -> jatah kemarin 100.000
const now = new Date(2026, 10, 20);
const tx = (type: "income" | "expense", amount: number, date: string, note: string | null = null) => ({ type, amount, date, note });
const base = [tx("income", 3_000_000, "2026-11-01", "Gaji"), tx("expense", 1_800_000, "2026-11-10", "Kos")];
const kemarin = (amount: number, note = "Makan") => tx("expense", amount, "2026-11-19", note);

describe("yesterdayLeftover: sisa jatah kemarin yang bisa ditabung", () => {
  it("sisanya dibulatkan turun ke ribuan", () => expect(yesterdayLeftover([...base, kemarin(57_400)], null, now)).toEqual({ day: "2026-11-19", amount: 42_000 }));

  it("menyimpannya mengembalikan jatah hari ini ke jatah kemarin", () => {
    const rows = [...base, kemarin(58_000)];
    const leftover = yesterdayLeftover(rows, null, now)!;
    const after = allowanceAfterSaving(rows, null, leftover.amount, now);
    expect(after).toMatchObject({ jatah: 100_000, percent: 100, broken: false });
  });

  it("kemarin tanpa catatan: tidak ditawarkan, mungkin cuma lupa mencatat", () => expect(yesterdayLeftover(base, null, now)).toBeNull());
  it("kemarin jebol atau pas habis: tidak ada sisa", () => {
    expect(yesterdayLeftover([...base, kemarin(130_000)], null, now)).toBeNull();
    expect(yesterdayLeftover([...base, kemarin(100_000)], null, now)).toBeNull();
  });
  it("sisa di bawah seribu tidak ditawarkan", () => expect(yesterdayLeftover([...base, kemarin(99_500)], null, now)).toBeNull());
  it("belum ada pemasukan: tidak ditawarkan", () => expect(yesterdayLeftover([kemarin(5_000)], null, now)).toBeNull());

  it("hari pertama siklus: uang siklus lama tidak diambil dari gaji baru", () => {
    const rows = [tx("income", 3_000_000, "2026-10-01"), tx("expense", 10_000, "2026-10-31"), tx("income", 3_000_000, "2026-11-01")];
    expect(yesterdayLeftover(rows, null, new Date(2026, 10, 1))).toBeNull();
  });

  it("tidak ditawarkan kalau menyimpannya membuat hari ini jebol", () => {
    // Jatah hari ini 103.818; setelah menyimpan 42.000 jadi 100.000
    const hariIni = (amount: number) => [...base, kemarin(58_000), tx("expense", amount, "2026-11-20", "Bensin")];
    expect(yesterdayLeftover(hariIni(100_000), null, now)?.amount).toBe(42_000);
    expect(yesterdayLeftover(hariIni(101_000), null, now)).toBeNull();
    expect(yesterdayLeftover(hariIni(250_000), null, now)).toBeNull();
  });

  it("yang dicatat hari ini tidak mengubah sisa kemarin", () =>
    expect(yesterdayLeftover([...base, kemarin(58_000), tx("expense", 20_000, "2026-11-20")], null, now)?.amount).toBe(42_000));
});

describe("depositAmount", () => {
  it("tidak melebihi kekurangan misinya", () => {
    expect(depositAmount(42_000, { target_amount: 3_000_000, current_amount: 1_260_000 })).toBe(42_000);
    expect(depositAmount(42_000, { target_amount: 100_000, current_amount: 70_000 })).toBe(30_000);
  });
});

describe("suggestDeposit: misi dan dompet yang terpilih duluan", () => {
  const goal = (id: string, name: string, deadline: string | null = null) => ({ id, name, deadline });
  const wallets = [
    { id: "a1", balance: 50_000 },
    { id: "a2", balance: 900_000 },
  ];
  const simpan = (note: string, date: string, account_id = "a1") => ({ type: "expense" as const, note, date, account_id });

  it("yang dipakai di setoran terakhir", () => {
    const history = [simpan("(Tabungan) Laptop", "2026-11-05", "a2"), simpan("(Tabungan) Liburan", "2026-11-12", "a1")];
    expect(suggestDeposit(history, [goal("g1", "Laptop"), goal("g2", "Liburan")], wallets)).toEqual({ goalId: "g2", accountId: "a1" });
  });
  it("belum pernah menabung: misi yang paling dekat tenggatnya dan dompet yang paling banyak isinya", () => {
    const goals = [goal("g1", "Laptop"), goal("g2", "Liburan", "2027-06-01"), goal("g3", "Mudik", "2027-03-01")];
    expect(suggestDeposit([], goals, wallets)).toEqual({ goalId: "g3", accountId: "a2" });
  });
  it("misi terakhir sudah selesai atau dihapus: pindah ke misi lain, dompetnya tetap", () =>
    expect(suggestDeposit([simpan("(Tabungan) Lama", "2026-11-12", "a1")], [goal("g1", "Laptop")], wallets)).toEqual({ goalId: "g1", accountId: "a1" }));
  it("tanpa misi atau dompet", () => expect(suggestDeposit([], [], [])).toEqual({ goalId: null, accountId: null }));
});

describe("readLeftoverSeen", () => {
  it("hanya menerima tanggal", () => {
    expect(readLeftoverSeen({ leftover_seen: "2026-11-19" })).toBe("2026-11-19");
    for (const bad of [null, {}, { leftover_seen: 5 }, { leftover_seen: "kemarin" }]) expect(readLeftoverSeen(bad)).toBeNull();
  });
});
