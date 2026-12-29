import { describe, expect, it } from "vitest";
import { dailyAllowance } from "./allowance";
import {
  brokenPattern,
  buildRecap,
  compareRecaps,
  finishedCycles,
  isRecapReady,
  readRecapSeen,
  recapStars,
  suggestShield,
  type RecapCycle,
  type RecapTransaction,
} from "./recap";

const tx = (type: RecapTransaction["type"], amount: number, date: string, name: string | null = null, note: string | null = null): RecapTransaction => ({
  type,
  amount,
  date,
  note,
  category_id: name && `id-${name}`,
  category: name ? { name } : null,
});
const keluar = (amount: number, date: string, name = "Makanan", note: string | null = null) => tx("expense", amount, date, name, note);
const gaji = (date: string, amount = 3_000_000) => tx("income", amount, date, "Gaji");
/** Tanggal ke-n dari November 2026. */
const nov = (day: number) => `2026-11-${String(day).padStart(2, "0")}`;

/** November kalender: 30 hari. */
const november: RecapCycle = { month: "2026-11", start: "2026-11-01", lastDay: "2026-11-30", end: "2026-12-01", planned: "2026-12-01" };
const oktober: RecapCycle = { month: "2026-10", start: "2026-10-01", lastDay: "2026-10-31", end: "2026-11-01", planned: "2026-11-01" };

describe("finishedCycles: siklus yang sudah tamat, yang terbaru dulu", () => {
  it("tanpa tanggal gajian memakai bulan kalender", () =>
    expect(finishedCycles([], null, new Date(2026, 11, 29), 2)).toEqual([november, oktober]));

  it("gajian tanggal 25: 25 Nov sampai 24 Des bernama Desember", () => {
    const [last] = finishedCycles([gaji("2026-11-25"), gaji("2026-12-25")], 25, new Date(2026, 11, 25), 1);
    expect(last).toEqual({ month: "2026-12", start: "2026-11-25", lastDay: "2026-12-24", end: "2026-12-25", planned: "2026-12-25" });
  });

  it("gaji yang cair lebih awal menutup siklusnya lebih awal", () => {
    const [last] = finishedCycles([gaji("2026-11-25"), gaji("2026-12-23")], 25, new Date(2026, 11, 24), 1);
    expect(last).toEqual({ month: "2026-12", start: "2026-11-25", lastDay: "2026-12-22", end: "2026-12-23", planned: "2026-12-25" });
  });

  it("tiap bulan dapat satu rekap, tanggal gajian berapa pun", () => {
    for (let payday = 1; payday <= 31; payday++) {
      const months = finishedCycles([], payday, new Date(2027, 11, 15), 24).map((c) => c.month);
      const first = months[months.length - 1];
      const [year, month] = first.split("-").map(Number);
      const expected = Array.from({ length: 24 }, (_, i) => {
        const d = new Date(year, month - 1 + (23 - i), 1);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      });
      expect(months, `gajian tanggal ${payday}`).toEqual(expected);
    }
  });

  it("siklusnya bersambung tanpa celah", () => {
    const cycles = finishedCycles([gaji("2026-10-23"), gaji("2026-11-20"), gaji("2026-12-24")], 25, new Date(2026, 11, 29), 3);
    expect(cycles[0].start).toBe(cycles[1].end);
    expect(cycles[1].start).toBe(cycles[2].end);
  });
});

describe("isRecapReady: rekap hanya ditawarkan kalau ada isinya", () => {
  const week = Array.from({ length: 7 }, (_, i) => keluar(10_000, nov(i + 1)));
  it("butuh minimal 7 hari yang ada catatannya", () => {
    expect(isRecapReady(week, november)).toBe(true);
    expect(isRecapReady(week.slice(1), november)).toBe(false);
  });
  it("beberapa catatan di hari yang sama dihitung satu hari", () =>
    expect(isRecapReady([...week.slice(1), keluar(5_000, nov(2))], november)).toBe(false));
  it("catatan di luar siklusnya tidak ikut", () => expect(isRecapReady(week, oktober)).toBe(false));
  it("butuh pengeluaran, bukan pemasukan saja", () =>
    expect(isRecapReady(week.map((t) => ({ ...t, type: "income" as const })), november)).toBe(false));
});

describe("buildRecap", () => {
  it("menjumlahkan masuk, keluar, dan sisa di siklusnya saja", () => {
    const recap = buildRecap([gaji(nov(1)), keluar(100_000, nov(2)), keluar(50_000, "2026-10-31"), keluar(50_000, "2026-12-01")], november);
    expect(recap).toMatchObject({ month: "2026-11", start: "2026-11-01", lastDay: "2026-11-30", length: 30, income: 3_000_000, expense: 100_000, left: 2_900_000 });
  });

  it("talangan dan pelunasan piutang tidak dihitung, tapi harinya tetap tercatat", () => {
    const recap = buildRecap(
      [gaji(nov(1)), keluar(900_000, nov(2), "Makanan", "(Talangan) Tiket"), tx("income", 900_000, nov(3), null, "(Piutang) Budi")],
      november
    );
    expect(recap).toMatchObject({ income: 3_000_000, expense: 0, recordedDays: 3, safeDays: 3, brokenDays: 0, categories: [], topDay: null });
  });

  it("uang yang ditabung bukan belanja: tidak jadi bos dan tetap dihitung sisa", () => {
    const recap = buildRecap(
      [gaji(nov(1)), keluar(40_000, nov(2)), keluar(800_000, nov(3), "Tabungan", "(Tabungan) Liburan")],
      november
    );
    expect(recap).toMatchObject({ expense: 40_000, left: 2_960_000, recordedDays: 3, brokenDays: 0 });
    expect(recap.categories.map((c) => c.name)).toEqual(["Makanan"]);
    expect(recap.topDay?.date).toBe(nov(2));
  });

  it("menandai tiap hari: aman, jebol, atau kosong", () => {
    // Jatah hari pertama 100.000
    const recap = buildRecap([gaji(nov(1)), keluar(100_000, nov(1)), keluar(100_001, nov(2))], november);
    expect(recap.days.slice(0, 3)).toEqual([
      { date: nov(1), state: "safe" },
      { date: nov(2), state: "broken" },
      { date: nov(3), state: "empty" },
    ]);
    expect(recap).toMatchObject({ recordedDays: 2, safeDays: 1, brokenDays: 1, emptyDays: 28 });
  });

  it("aman dan jebolnya sama dengan yang ditunjukkan BASE di hari itu", () => {
    const rows = [gaji("2026-10-25"), gaji("2026-11-25")];
    for (let i = 0; i < 28; i++) {
      const d = new Date(2026, 10, 25 + i);
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      rows.push(keluar(20_000 + ((i * 7919) % 13) * 14_000, date));
    }
    rows.push(gaji("2026-12-23"));
    const [cycle] = finishedCycles(rows, 25, new Date(2026, 11, 24), 1);
    const recap = buildRecap(rows, cycle);
    const base = recap.days.map(({ date }) => {
      const today = new Date(`${date}T00:00:00`);
      const known = rows.filter((r) => r.date <= date);
      return dailyAllowance(known, 25, today).broken ? "broken" : "safe";
    });
    expect(recap.days.map((d) => d.state)).toEqual(base);
    expect(new Set(base).size).toBe(2);
  });

  it("mengurutkan kategori dari yang terbesar beserta pukulan terbesarnya", () => {
    const recap = buildRecap(
      [gaji(nov(1)), keluar(30_000, nov(2)), keluar(50_000, nov(5)), keluar(120_000, nov(6), "Belanja"), keluar(10_000, nov(7))],
      november
    );
    expect(recap.categories).toEqual([
      { id: "id-Belanja", name: "Belanja", total: 120_000, count: 1, share: 57, biggest: { amount: 120_000, date: nov(6) } },
      { id: "id-Makanan", name: "Makanan", total: 90_000, count: 3, share: 43, biggest: { amount: 50_000, date: nov(5) } },
    ]);
  });

  it("hari terboros memuat tiga belanja terbesar dan jumlah sisanya", () => {
    const recap = buildRecap(
      [
        gaji(nov(1)),
        keluar(99_000, nov(2)),
        keluar(40_000, nov(3), "Transport", "Bensin"),
        keluar(350_000, nov(3), "Belanja", "Sepatu"),
        keluar(5_000, nov(3), "Makanan", " "),
        keluar(96_000, nov(3)),
      ],
      november
    );
    expect(recap.topDay).toEqual({
      date: nov(3),
      total: 491_000,
      items: [
        { name: "Sepatu", amount: 350_000 },
        { name: "Makanan", amount: 96_000 },
        { name: "Bensin", amount: 40_000 },
      ],
      more: 1,
    });
  });
});

describe("recapStars", () => {
  const base = { ...buildRecap([], november), income: 4_500_000, left: 612_000, recordedDays: 28, safeDays: 23 };
  it("contoh di sketsa: dua bintang, hari aman kurang satu", () =>
    expect(recapStars(base)).toEqual({
      count: 2,
      left: { earned: true },
      records: { earned: true, target: 25, short: 0 },
      safe: { earned: false, target: 24, short: 1 },
    }));
  it("uang pas-pasan atau minus tidak dapat bintang", () => {
    expect(recapStars({ ...base, left: 0 }).left.earned).toBe(false);
    expect(recapStars({ ...base, left: -1 }).left.earned).toBe(false);
  });
  it("target ikut panjang siklusnya", () => expect(recapStars({ ...base, length: 28 })).toMatchObject({ records: { target: 23 }, safe: { target: 22 } }));
});

describe("brokenPattern: kapan biasanya jebol", () => {
  const days = (...broken: number[]) => Array.from({ length: 30 }, (_, i) => ({ date: nov(i + 1), state: broken.includes(i + 1) ? ("broken" as const) : ("safe" as const) }));
  it("tidak ada yang jebol", () => expect(brokenPattern(days())).toEqual({ kind: "none", total: 0 }));
  it("kebanyakan di akhir pekan, menyebut hari yang paling sering", () =>
    // 7, 14, 28 Sabtu; 8 Minggu; 4 Rabu
    expect(brokenPattern(days(4, 7, 8, 14, 28))).toEqual({ kind: "weekend", count: 4, total: 5, weekday: 6 }));
  it("berulang di hari kerja yang sama", () =>
    // 2, 9 Senin; 4 Rabu
    expect(brokenPattern(days(2, 4, 9))).toEqual({ kind: "weekday", count: 2, total: 3, weekday: 1 }));
  it("terpencar", () => expect(brokenPattern(days(2, 4))).toEqual({ kind: "scattered", total: 2 }));
  it("sekali di akhir pekan belum jadi kebiasaan", () => expect(brokenPattern(days(7))).toEqual({ kind: "scattered", total: 1 }));
});

describe("compareRecaps", () => {
  const recap = (over: object) => ({ ...buildRecap([], november), ...over });
  const cat = (name: string, total: number) => ({ id: `id-${name}`, name, total, count: 1, share: 0, biggest: { amount: total, date: nov(1) } });

  it("contoh di sketsa: menang di ketiganya", () => {
    const now = recap({ expense: 3_888_000, left: 612_000, safeDays: 23, categories: [cat("Makanan", 1_322_000), cat("Belanja", 972_000)] });
    const before = recap({ expense: 4_230_000, left: 270_000, safeDays: 19, categories: [cat("Makanan", 1_610_000), cat("Belanja", 640_000)] });
    expect(compareRecaps(now, before)).toEqual({
      outcome: "win",
      expense: { current: 3_888_000, previous: 4_230_000, diff: -342_000, percent: -8, result: "better" },
      left: { current: 612_000, previous: 270_000, diff: 342_000, result: "better" },
      safe: { current: 23, previous: 19, diff: 4, result: "better" },
      saved: { name: "Makanan", diff: -288_000 },
      risen: { name: "Belanja", diff: 332_000 },
    });
  });
  it("kalah dan seri", () => {
    const a = recap({ expense: 200, left: 100, safeDays: 5 });
    const b = recap({ expense: 100, left: 200, safeDays: 6 });
    expect(compareRecaps(a, b).outcome).toBe("lose");
    expect(compareRecaps(b, a).outcome).toBe("win");
    expect(compareRecaps(a, a).outcome).toBe("draw");
    expect(compareRecaps(a, { ...b, safeDays: 5, left: 0 }).outcome).toBe("draw");
  });
  it("selisih di bawah satu persen dianggap sama", () =>
    expect(compareRecaps(recap({ expense: 1_000_000 }), recap({ expense: 1_002_000 })).expense).toMatchObject({ percent: 0, result: "same" }));
  it("bulan lalu tanpa pengeluaran tidak punya persen", () =>
    expect(compareRecaps(recap({ expense: 50_000 }), recap({ expense: 0 })).expense).toMatchObject({ percent: null, result: "worse" }));
  it("kategori yang hilang bulan ini dihitung hemat, yang baru dihitung naik", () =>
    expect(compareRecaps(recap({ categories: [cat("Hobi", 50_000)] }), recap({ categories: [cat("Hiburan", 80_000)] }))).toMatchObject({
      saved: { name: "Hiburan", diff: -80_000 },
      risen: { name: "Hobi", diff: 50_000 },
    }));
});

describe("suggestShield: misi bulan depan", () => {
  const recap = (...cats: [string, number][]) =>
    buildRecap(cats.map(([name, total]) => keluar(total, nov(1), name)), november);

  it("contoh di sketsa: kategori yang paling naik, di tengah-tengah dua bulan", () =>
    expect(suggestShield(recap(["Makanan", 1_322_000], ["Belanja", 972_000]), recap(["Makanan", 1_610_000], ["Belanja", 640_000]))).toEqual({
      categoryId: "id-Belanja",
      name: "Belanja",
      amount: 800_000,
      current: 972_000,
      previous: 640_000,
      top: false,
    }));
  it("contoh di sketsa: rekap pertama menyasar kategori terbesar, 10% lebih ketat", () =>
    expect(suggestShield(recap(["Makanan", 1_322_000], ["Belanja", 972_000]), null)).toEqual({
      categoryId: "id-Makanan",
      name: "Makanan",
      amount: 1_200_000,
      current: 1_322_000,
      previous: null,
      top: true,
    }));
  it("tidak memotong lebih dari seperlima, walau kategorinya baru muncul", () =>
    expect(suggestShield(recap(["Hobi", 1_000_000]), recap(["Makanan", 10_000]))).toMatchObject({ name: "Hobi", amount: 800_000, previous: 0 }));
  it("tidak menyuruh menghemat tagihan, kesehatan, atau pendidikan", () => {
    expect(suggestShield(recap(["Tagihan", 2_000_000], ["Kosmetik", 200_000]), null)).toMatchObject({ name: "Kosmetik", top: false });
    expect(suggestShield(recap(["Kesehatan", 2_000_000], ["Pendidikan", 1_000_000], ["Kos", 900_000]), null)).toBeNull();
  });
  it("kalau tidak ada yang naik, kembali ke kategori terbesar", () =>
    expect(suggestShield(recap(["Makanan", 500_000]), recap(["Makanan", 900_000]))).toMatchObject({ name: "Makanan", amount: 450_000, previous: null, top: true }));
  it("batasnya selalu di bawah yang terpakai", () => {
    for (const total of [3_000, 6_000, 52_000, 111_000, 560_000]) {
      const shield = suggestShield(recap(["Makanan", total]), null);
      if (shield) expect(shield.amount).toBeLessThan(total);
    }
  });
  it("pengeluaran tanpa kategori tidak bisa dipasangi perisai", () =>
    expect(suggestShield(buildRecap([tx("expense", 500_000, nov(1))], november), null)).toBeNull());
});

describe("readRecapSeen", () => {
  it("hanya menerima bulan yang sah", () => {
    expect(readRecapSeen({ recap_seen: "2026-12" })).toBe("2026-12");
    for (const raw of [undefined, null, 202612, "2026-13", "kemarin"]) expect(readRecapSeen({ recap_seen: raw })).toBeNull();
    expect(readRecapSeen(undefined)).toBeNull();
  });
});
