import { describe, expect, it } from "vitest";
import { MAX_HELD, addHeld, heldDaysLeft, heldText, readHeld, settleHeld, sortHeld, type HeldList } from "./held";
import { parseQuickEntry } from "./quick-add";

const now = new Date(2027, 0, 15, 9, 30);
const item = (id: string, since: string, name = "Sepatu", amount = 350_000) => ({ id, name, amount, since });
const kosong: HeldList = { items: [], count: 0, total: 0 };

describe("menunggu tiga hari", () => {
  it("menghitung sisa harinya", () => {
    expect(heldDaysLeft(item("a", "2027-01-15"), now)).toBe(3);
    expect(heldDaysLeft(item("a", "2027-01-13"), now)).toBe(1);
    expect(heldDaysLeft(item("a", "2027-01-12"), now)).toBe(0);
    expect(heldDaysLeft(item("a", "2026-12-30"), now)).toBe(0);
  });
  it("memisahkan yang sudah waktunya, yang terlama dulu", () => {
    const items = [item("a", "2027-01-14"), item("b", "2027-01-12"), item("c", "2027-01-13"), item("d", "2027-01-02")];
    const { due, waiting } = sortHeld(items, now);
    expect(due.map((i) => i.id)).toEqual(["d", "b"]);
    expect(waiting.map((i) => i.id)).toEqual(["c", "a"]);
  });
});

describe("addHeld", () => {
  it("menambah barang", () => expect(addHeld(kosong, item("a", "2027-01-15"))).toEqual({ ...kosong, items: [item("a", "2027-01-15")] }));
  it("menahan barang yang sama lagi mengulang tunggunya, bukan menggandakan", () => {
    const list = { items: [item("a", "2027-01-12"), item("b", "2027-01-13", "Tas")], count: 1, total: 5_000 };
    const next = addHeld(list, item("x", "2027-01-15", "Sepatu", 300_000), "a");
    expect(next).toEqual({ items: [item("b", "2027-01-13", "Tas"), item("x", "2027-01-15", "Sepatu", 300_000)], count: 1, total: 5_000 });
  });
  it("menolak kalau penuh, kecuali menggantikan yang ada", () => {
    const full = { ...kosong, items: Array.from({ length: MAX_HELD }, (_, i) => item(`i${i}`, "2027-01-14")) };
    expect(addHeld(full, item("x", "2027-01-15"))).toBeNull();
    expect(addHeld(full, item("x", "2027-01-15"), "i3")?.items).toHaveLength(MAX_HELD);
  });
});

describe("settleHeld", () => {
  const list = { items: [item("a", "2027-01-12"), item("b", "2027-01-13", "Tas", 180_000)], count: 4, total: 900_000 };
  it("dilupakan: harganya masuk hitungan yang tidak jadi keluar", () =>
    expect(settleHeld(list, "a", "forgotten")).toEqual({ items: [list.items[1]], count: 5, total: 1_250_000 }));
  it("dibeli atau dihapus: hanya keluar dari daftar", () => {
    expect(settleHeld(list, "a", "bought")).toEqual({ ...list, items: [list.items[1]] });
    expect(settleHeld(list, "a", "removed")).toEqual({ ...list, items: [list.items[1]] });
  });
  it("menekan dua kali tidak menghitung dua kali", () => expect(settleHeld(settleHeld(list, "a", "forgotten"), "a", "forgotten")).toMatchObject({ count: 5, total: 1_250_000 }));
});

describe("heldText: isi kolom Cek Dulu dari barang yang ditahan", () => {
  const context = { accounts: [{ id: "a1", name: "BCA" }], categories: [{ id: "c1", name: "Belanja", type: "expense" as const }], history: [] };
  it.each(["Sepatu", "Sepatu 42", "2 kemeja", "Headset JBL 500"])("%s terbaca lagi dengan harga yang sama", (name) =>
    expect(parseQuickEntry(heldText({ name, amount: 1_350_000 }), context)).toMatchObject({ note: name, amount: 1_350_000 }));
  it("harganya di belakang seperti biasa diketik", () => expect(heldText({ name: "Sepatu", amount: 350_000 })).toBe("Sepatu 350.000"));
});

describe("readHeld", () => {
  it("membaca yang tersimpan", () => {
    const held = { items: [item("a", "2027-01-12")], count: 2, total: 70_000 };
    expect(readHeld({ held })).toEqual(held);
  });
  it("menyaring yang rusak", () => {
    expect(readHeld(null)).toEqual(kosong);
    expect(readHeld({ held: "x" })).toEqual(kosong);
    expect(readHeld({ held: { items: [null, { id: 1 }, item("a", "besok"), { ...item("b", "2027-01-12"), amount: -5 }, item("c", "2027-01-12")], count: "3", total: -1 } })).toEqual({
      ...kosong,
      items: [item("c", "2027-01-12")],
    });
  });
});
