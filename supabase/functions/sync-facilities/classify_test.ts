import { assertEquals } from "jsr:@std/assert@1";
import { classify, dedupe, sameSite, titleCase } from "./classify.ts";

const base = { FacName: "METALX ALUMINUM CONVERSIONS LLC", FacStreet: "1 MAIN ST", FacCity: "WABASH", FacState: "IN", FacZip: "46992", RegistryID: "1", FacSICCodes: "3341", FacNAICSCodes: "331314", FacLat: "40.8", FacLong: "-85.8", GHGFlag: "N", Insp5yrFlag: "1" };

Deno.test("secondary smelter is small unless it reports greenhouse gases", () => {
  assertEquals(classify(base)?.categories, ["secondary_smelter"]);
  assertEquals(classify({ ...base, GHGFlag: "Y" })?.categories, ["large_smelter"]);
  assertEquals(classify({ ...base, GHGFlag: "Y" })?.size, "large");
});
Deno.test("not inspected in five years, no coordinates or outside the U.S. is left out", () => {
  assertEquals(classify({ ...base, Insp5yrFlag: "0" }), null);
  assertEquals(classify({ ...base, FacLat: null }), null);
  assertEquals(classify({ ...base, FacState: "PR" }), null);
});
Deno.test("one plant can hold several categories", () => {
  assertEquals(classify({ ...base, FacNAICSCodes: "331314 423930 331524" })?.categories, ["secondary_smelter", "recycler", "foundry"]);
});
Deno.test("zinc-only die casters and unrelated scrap sites are left out", () => {
  assertEquals(classify({ ...base, FacNAICSCodes: "331523", FacSICCodes: "3364" }), null);
  assertEquals(classify({ ...base, FacNAICSCodes: "331523", FacSICCodes: "3363 3364" })?.categories, ["die_casting"]);
  assertEquals(classify({ ...base, FacName: "CMC STEEL", FacNAICSCodes: "331110 423930", FacSICCodes: "5093" }), null);
  assertEquals(classify({ ...base, FacName: "MORRISTOWN SHREDDER, INC.", FacNAICSCodes: "423930", FacSICCodes: "5093" })?.categories, ["shredding_sorting"]);
});
Deno.test("duplicate registry entries of one plant merge into one record", () => {
  const a = classify(base)!, b = classify({ ...base, RegistryID: "2", FacName: "METALX LLC - WABASH", FacNAICSCodes: "331524", FacLat: "40.801" })!;
  const far = classify({ ...base, RegistryID: "3", FacLat: "41.5" })!;
  const out = dedupe([a, b, far]);
  assertEquals(out.length, 2);
  assertEquals(out[0].categories, ["secondary_smelter", "foundry"]);
});
Deno.test("curated plant matches its registry entry by place and name", () => {
  assertEquals(sameSite({ name: "Owl’s Head Alloys Bowling Green", lat: 37, lng: -86.4, state: "KY" }, { name: "OWLS HEAD ALLOYS INC", lat: 37.03, lng: -86.42, state: "KY" }, 15), true);
  assertEquals(sameSite({ name: "Real Alloy Wabash", lat: 40.8, lng: -85.8, state: "IN" }, { name: "METALX ALUMINUM CONVERSIONS", lat: 40.8, lng: -85.8, state: "IN" }, 15), false);
});
Deno.test("names are readable", () => assertEquals(titleCase("ACE METAL CORP  LLC"), "Ace Metal Corp LLC"));
