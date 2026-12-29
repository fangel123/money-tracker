// @vitest-environment node
import { describe, expect, it } from "vitest";
import { localNow, toDateStr } from "./payday";

describe("localNow di server", () => {
  it("jam 03.00 WIB sudah hari berikutnya, bukan tanggal UTC", () => {
    expect(toDateStr(localNow(new Date("2026-12-28T20:00:26Z")))).toBe("2026-12-29");
  });
  it("tepat sebelum dan sesudah tengah malam WIB, termasuk ganti tahun", () => {
    expect(toDateStr(localNow(new Date("2026-12-31T16:59:59Z")))).toBe("2026-12-31");
    expect(toDateStr(localNow(new Date("2026-12-31T17:00:00Z")))).toBe("2027-01-01");
  });
});
