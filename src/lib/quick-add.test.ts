import { describe, expect, it } from "vitest";
import { parseQuickEntry } from "./quick-add";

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
