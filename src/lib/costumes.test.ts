import { describe, expect, it } from "vitest";
import { costumeProgress, isUnlocked, newCostume, readCostume, readSeenLevel, xpForLevel } from "./costumes";

describe("kostum", () => {
  it("XP total per level sesuai Koin Quest", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(5)).toBe(520);
    expect(xpForLevel(8)).toBe(1120);
  });
  it("terbuka sesuai level", () => {
    expect(isUnlocked("glasses", 4)).toBe(false);
    expect(isUnlocked("glasses", 5)).toBe(true);
  });
  it("kemajuan ke kostum berikutnya", () => {
    expect(costumeProgress(580)).toEqual({ next: { id: "scarf", level: 8 }, xpLeft: 540, percent: 10 });
    expect(costumeProgress(99_999)).toBeNull();
  });
  it("mengumumkan kostum tertinggi yang baru terbuka", () => {
    expect(newCostume(4, 5)?.id).toBe("glasses");
    expect(newCostume(2, 6)?.id).toBe("glasses");
    expect(newCostume(5, 7)).toBeNull();
    expect(newCostume(6, 5)).toBeNull();
  });
  it("data yang tidak dikenal kembali ke polos", () => {
    expect(readCostume({ costume: "crown" })).toBe("crown");
    expect(readCostume({ costume: "roket" })).toBe("plain");
    expect(readCostume(null)).toBe("plain");
    expect(readSeenLevel({ costume_level: 4 })).toBe(4);
    expect(readSeenLevel({ costume_level: "x" })).toBeNull();
    expect(readSeenLevel({})).toBeNull();
  });
});
