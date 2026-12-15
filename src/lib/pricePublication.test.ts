import { describe, expect, it } from "vitest";
import { isUnverifiedMidwestPrice } from "./pricePublication";

const base = { code: "OTHER", source_url: "https://example.org/", source: "Independent source" };
describe("Midwest numeric publication gate", () => {
  it("withholds every imported MW grade even with changed source metadata", () => {
    expect(isUnverifiedMidwestPrice({ ...base, code: "MW-AL-CAST" })).toBe(true);
  });
  it("also recognizes source URL and display name", () => {
    expect(isUnverifiedMidwestPrice({ ...base, source_url: "https://midwestmetals.ca/price-list/" })).toBe(true);
    expect(isUnverifiedMidwestPrice({ ...base, source: "Midwest Metals posted yard buying price" })).toBe(true);
  });
  it("does not suppress unrelated series or fail on a missing URL", () => {
    expect(isUnverifiedMidwestPrice(base)).toBe(false);
    expect(isUnverifiedMidwestPrice({ ...base, source_url: null })).toBe(false);
  });
});
