import { describe, expect, it } from "vitest";
import { matchesFilters, visibleCategories } from "./facilities";

const plant = { categories: ["secondary_smelter", "foundry"], state: "AL", size: null, scrap_types: ["Dross"], capabilities: ["Melting & alloying"] };
const none = { state: "", size: "", material: "", capability: "" };

describe("map categories", () => {
  it("keeps a multi-category facility while one of its categories is on", () => {
    expect(visibleCategories(plant, ["secondary_smelter"])).toEqual(["foundry"]);
    expect(visibleCategories(plant, ["secondary_smelter", "foundry"])).toEqual([]);
    expect(visibleCategories(plant, [])).toEqual(["secondary_smelter", "foundry"]);
  });
  it("filters by state, size, material and capability", () => {
    expect(matchesFilters(plant, none)).toBe(true);
    expect(matchesFilters(plant, { ...none, state: "TX" })).toBe(false);
    expect(matchesFilters(plant, { ...none, size: "unclassified" })).toBe(true);
    expect(matchesFilters(plant, { ...none, size: "large" })).toBe(false);
    expect(matchesFilters(plant, { ...none, material: "Dross" })).toBe(true);
    expect(matchesFilters(plant, { ...none, capability: "Die casting" })).toBe(false);
  });
});
