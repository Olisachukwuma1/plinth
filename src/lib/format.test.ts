import { describe, expect, it } from "vitest";
import { formatHarvested, formatPricePerUnit } from "@/lib/format";

const now = new Date("2026-11-27T15:30:00.000Z");

describe("formatPricePerUnit", () => {
  it("shows dollars per unit from integer cents", () => {
    expect(formatPricePerUnit(450, "kg")).toBe("$4.50 / kg");
    expect(formatPricePerUnit(5500, "bag")).toBe("$55.00 / bag");
  });
});

describe("formatHarvested", () => {
  it("uses relative wording by calendar day", () => {
    expect(formatHarvested("2026-11-27T00:00:00.000Z", now)).toBe("Harvested today");
    expect(formatHarvested("2026-11-26T00:00:00.000Z", now)).toBe("Harvested yesterday");
    expect(formatHarvested("2026-11-24T00:00:00.000Z", now)).toBe("Harvested 3 days ago");
  });

  it("returns null when there is no harvest date", () => {
    expect(formatHarvested(null, now)).toBeNull();
  });
});
