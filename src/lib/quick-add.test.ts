import { describe, expect, it } from "vitest";
import { frequentEntries, parseQuickEntry } from "./quick-add";

const context = {
  accounts: [{ id: "a1", name: "BCA", type: "bank" }],
  categories: [
    { id: "c1", name: "Makan", type: "expense" as const },
    { id: "c2", name: "Gaji", type: "income" as const },
  ],
  history: [],
};

describe("parseQuickEntry", () => {
  it("menebak jenis dari kata", () => expect(parseQuickEntry("bonus 50rb", context)?.type).toBe("income"));
  it("jenis bisa dikunci ke pengeluaran", () =>
    expect(parseQuickEntry("+masuk bioskop 50rb", { ...context, type: "expense" })).toMatchObject({ type: "expense", amount: 50_000, categoryId: "c1" }));
});

describe("setoran tabungan bukan jajan yang bisa diulang", () => {
  const simpan = (date: string) => ({ type: "expense", amount: 42_000, note: "(Tabungan) Liburan", account_id: "a1", category_id: "c9", date });
  const history = ["2026-11-01", "2026-11-02", "2026-11-03"].map(simpan);

  it("tidak ditawarkan di saran, karena mengulangnya tidak mengisi misinya", () => expect(frequentEntries(history, [])).toEqual([]));
  it("tidak dipakai menebak kategori", () => {
    const categories = [...context.categories, { id: "c9", name: "Tabungan", type: "expense" as const }];
    expect(parseQuickEntry("liburan 500rb", { ...context, categories, history })?.categoryId).toBe("c1");
  });
});
