import { describe, expect, it } from "vitest";
import { MAX_DEBT_NAME, readSplitName, splitEqually, splitName, splitRecords } from "./split";

describe("splitEqually", () => {
  it("membagi rata", () => expect(splitEqually(120_000, 2)).toEqual({ mine: 40_000, each: 40_000 }));
  it("sisa pembulatan ditanggung pembayar", () => expect(splitEqually(100_000, 2)).toEqual({ mine: 33_334, each: 33_333 }));
  it("tanpa teman, semuanya bagianku", () => expect(splitEqually(50_000, 0)).toEqual({ mine: 50_000, each: 0 }));
});

describe("nama piutang patungan", () => {
  it("bisa dibaca balik", () => {
    expect(splitName("Budi", "Makan malam")).toBe("Budi · Makan malam");
    expect(readSplitName("Budi · Makan malam")).toEqual({ person: "Budi", event: "Makan malam" });
  });
  it("dipotong supaya tetap lolos batas nama utang", () => {
    const name = splitName("Budi", "Makan malam ulang tahun bareng teman kantor lama");
    expect(name.length).toBeLessThanOrEqual(MAX_DEBT_NAME);
    expect(readSplitName(name)?.person).toBe("Budi");
  });
  it("tanda pemisah di nama teman tidak merusak bacaan", () =>
    expect(readSplitName(splitName("Budi · kos", "Futsal"))).toEqual({ person: "Budi kos", event: "Futsal" }));
  it("utang biasa bukan patungan", () => expect(readSplitName("Pinjaman Bank")).toBeNull());
});

describe("catatan patungan", () => {
  it("bagianku dan talangan teman dicatat terpisah, jumlahnya tetap total", () =>
    expect(splitRecords("Makan malam", 120_000, [40_000, 40_000])).toEqual([
      { note: "Makan malam", amount: 40_000 },
      { note: "(Talangan) Makan malam", amount: 80_000 },
    ]));
  it("kalau semuanya bagian teman, hanya ada talangan", () =>
    expect(splitRecords("Tiket", 100_000, [100_000])).toEqual([{ note: "(Talangan) Tiket", amount: 100_000 }]));
});
