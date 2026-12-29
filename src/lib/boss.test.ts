import { describe, expect, it } from "vitest";
import { bossHistory, bossOf, bossWeek, mondayOf, newBossWin, readBossSeen, type BossTransaction } from "./boss";
import { toDateStr } from "./payday";
import { buildRecap, finishedCycles } from "./recap";

const tx = (type: BossTransaction["type"], amount: number, date: string, note: string | null = null): BossTransaction => ({ type, amount, date, note });
const gaji = tx("income", 3_100_000, "2026-12-25", "Gaji");
/** Tanggal ke-n dari Januari 2027; 11 Januari hari Senin. */
const jan = (day: number) => `2027-01-${String(day).padStart(2, "0")}`;
const aman = (day: number) => tx("expense", 10_000, jan(day), "Makan");
const jebol = (day: number) => tx("expense", 900_000, jan(day), "Konser");
const states = (rows: BossTransaction[], now: Date) => bossWeek(rows, 25, "2027-01-11", now).days.map((d) => d.state);

describe("bosnya gantian tiap Senin", () => {
  it("empat bos bergiliran", () =>
    expect(["2026-12-21", "2026-12-28", "2027-01-04", "2027-01-11", "2027-01-18"].map(bossOf)).toEqual(["coffee", "delivery", "discount", "hungry", "coffee"]));
  it("minggunya mulai Senin", () => {
    expect(mondayOf(new Date(2027, 0, 11))).toBe("2027-01-11");
    expect(mondayOf(new Date(2027, 0, 17, 23, 59))).toBe("2027-01-11");
    expect(mondayOf(new Date(2027, 0, 1))).toBe("2026-12-28");
  });
});

describe("bossWeek: satu hari aman satu pukulan", () => {
  const rows = [gaji, aman(11), aman(12), jebol(13), aman(14), aman(15)];

  it("seperti di sketsa: Jumat, tiga pukulan, hari ini belum dihitung", () => {
    const week = bossWeek(rows, 25, "2027-01-11", new Date(2027, 0, 15));
    expect(week).toMatchObject({ boss: "hungry", start: "2027-01-11", end: "2027-01-17", hits: 3, hitsLeft: 2, status: "fighting", winnable: true });
    expect(week.days.map((d) => d.state)).toEqual(["safe", "safe", "broken", "safe", "pending", "pending", "pending"]);
    expect(week.days.map((d) => d.today)).toEqual([false, false, false, false, true, false, false]);
  });

  it("hari ini yang sudah jebol langsung ketahuan", () => expect(states([gaji, jebol(11)], new Date(2027, 0, 11))[0]).toBe("broken"));
  it("hari tanpa catatan tidak memukul", () => expect(states([gaji, aman(11), aman(13)], new Date(2027, 0, 14))).toEqual(["safe", "empty", "safe", "pending", "pending", "pending", "pending"]));
  it("tanpa pemasukan belum ada jatah, jadi harinya tidak dihitung", () => {
    const rows = [aman(4), aman(5), aman(11), jebol(12)];
    expect(states(rows, new Date(2027, 0, 14)).slice(0, 3)).toEqual(["empty", "empty", "empty"]);
    expect(states([...rows, tx("income", 3_100_000, jan(12), "Gaji"), aman(13)], new Date(2027, 0, 14)).slice(0, 3)).toEqual(["empty", "broken", "safe"]);
    expect(bossHistory(rows, 25, new Date(2027, 0, 14))).toEqual([]);
  });
  it("menabung bukan jebol", () => expect(states([gaji, tx("expense", 900_000, jan(11), "(Tabungan) Liburan")], new Date(2027, 0, 12))[0]).toBe("safe"));

  it("pukulan kelima mengalahkannya, sebelum Minggu pun bisa", () => {
    const five = [gaji, ...[11, 12, 13, 14, 15].map(aman)];
    expect(bossWeek(five, 25, "2027-01-11", new Date(2027, 0, 15)).status).toBe("fighting");
    expect(bossWeek(five, 25, "2027-01-11", new Date(2027, 0, 16))).toMatchObject({ status: "won", hits: 5, hitsLeft: 0 });
  });

  it("kurang dari lima sampai Minggu lewat: kabur", () => {
    expect(bossWeek(rows, 25, "2027-01-11", new Date(2027, 0, 17))).toMatchObject({ hits: 4, status: "fighting", winnable: true });
    expect(bossWeek(rows, 25, "2027-01-11", new Date(2027, 0, 18))).toMatchObject({ hits: 4, status: "escaped", winnable: false });
  });

  it("tahu kapan sudah tidak terkejar", () => {
    const three = [gaji, jebol(11), jebol(12), jebol(13)];
    expect(bossWeek(three, 25, "2027-01-11", new Date(2027, 0, 12)).winnable).toBe(true);
    expect(bossWeek(three, 25, "2027-01-11", new Date(2027, 0, 13)).winnable).toBe(false);
  });
});

describe("aman dan jebolnya sama dengan rekap", () => {
  it("di setiap hari dua siklus, juga saat gajinya cair lebih awal", () => {
    const rows = [tx("income", 3_000_000, "2026-09-25"), tx("income", 3_000_000, "2026-10-23"), tx("income", 3_000_000, "2026-11-25"), tx("income", 3_000_000, "2026-12-25")];
    for (let i = 0; i < 91; i++) if (i % 11) rows.push(tx("expense", 15_000 + ((i * 7919) % 13) * 16_000, toDateStr(new Date(2026, 8, 25 + i))));
    const now = new Date(2026, 11, 26);
    const recap = new Map(finishedCycles(rows, 25, now, 2).flatMap((cycle) => buildRecap(rows.map((r) => ({ ...r, category_id: null })), cycle).days.map((d) => [d.date, d.state] as const)));
    const compared: string[] = [];
    for (let monday = new Date(2026, 9, 26); monday < now; monday.setDate(monday.getDate() + 7)) {
      for (const d of bossWeek(rows, 25, toDateStr(monday), now).days) {
        if (!recap.has(d.date)) continue;
        expect(`${d.date} ${d.state}`).toBe(`${d.date} ${recap.get(d.date)}`);
        compared.push(d.state);
      }
    }
    expect(compared.length).toBeGreaterThan(50);
    expect(new Set(compared)).toEqual(new Set(["safe", "broken", "empty"]));
  });
});

describe("bossHistory: minggu yang sudah ada hasilnya, terbaru dulu", () => {
  const five = (monday: number) => [0, 1, 2, 3, 4].map((i) => aman(monday + i));
  const summary = (rows: BossTransaction[], now: Date) => bossHistory(rows, 25, now).map((w) => `${w.start} ${w.boss} ${w.status}`);

  it("menang, kabur, dan minggu ini kalau sudah menang", () => {
    const rows = [gaji, ...five(4), aman(11), aman(12), ...five(18)];
    // Gaji 25 Desember jatuh di hari Jumat, jadi minggu itu tidak dihitung; 28 Desember tanpa catatan
    expect(summary(rows, new Date(2027, 0, 23))).toEqual(["2027-01-18 coffee won", "2027-01-11 hungry escaped", "2027-01-04 discount won"]);
  });
  it("minggu yang masih berjalan belum dicatat", () => expect(summary([gaji, ...five(4), aman(11)], new Date(2027, 0, 12))).toEqual(["2027-01-04 discount won"]));
  it("minggu pertama hanya dihitung kalau masih sempat lima hari", () => {
    const from = (day: number) => summary([tx("income", 3_000_000, jan(day)), aman(day)], new Date(2027, 0, 18));
    expect(from(13)).toEqual(["2027-01-11 hungry escaped"]);
    expect(from(14)).toEqual([]);
  });
  it("tanpa catatan", () => expect(bossHistory([], 25, new Date(2027, 0, 18))).toEqual([]));
  it("lima tahun catatan tetap cepat", () => {
    const rows: BossTransaction[] = [];
    for (let i = 0; i < 1825; i++) {
      const day = new Date(2022, 0, 1 + i);
      if (i === 0 || day.getDate() === 25) rows.push(tx("income", 5_000_000, toDateStr(day), "Gaji"));
      for (let k = 0; k < 8; k++) rows.push(tx("expense", 9_000 + k * 1_000, toDateStr(day)));
    }
    const started = performance.now();
    expect(bossHistory(rows, 25, new Date(2027, 0, 1)).length).toBeGreaterThan(250);
    expect(performance.now() - started).toBeLessThan(1500);
  });
});

describe("newBossWin: kemenangan yang belum diumumkan", () => {
  const five = [gaji, ...[11, 12, 13, 14, 15].map(aman)];
  it("minggu ini atau minggu lalu", () => {
    expect(newBossWin(five, 25, null, new Date(2027, 0, 16))?.start).toBe("2027-01-11");
    expect(newBossWin(five, 25, "2027-01-04", new Date(2027, 0, 20))?.start).toBe("2027-01-11");
  });
  it("sekali saja", () => expect(newBossWin(five, 25, "2027-01-11", new Date(2027, 0, 16))).toBeNull());
  it("belum menang atau sudah lama lewat", () => {
    expect(newBossWin(five, 25, null, new Date(2027, 0, 15))).toBeNull();
    expect(newBossWin(five, 25, null, new Date(2027, 0, 26))).toBeNull();
  });
  it("membaca tanda dari metadata", () => {
    expect(readBossSeen({ boss_seen: "2027-01-11" })).toBe("2027-01-11");
    expect(readBossSeen({ boss_seen: true })).toBeNull();
    expect(readBossSeen(null)).toBeNull();
  });
});
