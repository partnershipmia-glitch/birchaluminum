import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { parsePrice, parsePriceList, displayName } from "./parse.ts";

const card = (title: string, price: string, group: string) => `
<div class="ptp-design4-col"><div class="ptp-design4-circle"><div class="ptp-design4-front">
  <div class="ptp-design4-title ptp-design4-color-1-font">${title}</div>
  <div class="ptp-design4-price ptp-design4-color-1-font"><span class="ptp-design4-total">${price}</span></div>
  <div class="ptp-design4-description">${group}</div>
</div><div class="ptp-design4-back"><div class="ptp-design4-title">${title}</div></div></div></div>`;

Deno.test("cents and dollars are read as dollars", () => {
  assertEquals(parsePrice("51¢"), 0.51);
  assertEquals(parsePrice("$ 2.22"), 2.22);
  assertEquals(parsePrice("$ 325"), 325);
  assertEquals(parsePrice("call"), null);
  assertEquals(parsePrice(""), null);
});

Deno.test("names carry the metal group", () => {
  assertEquals(displayName("Cans", "Aluminum", false), "Aluminum Cans");
  assertEquals(displayName("Old Aluminum", "Aluminum", false), "Old Aluminum");
  assertEquals(displayName("Radiator", "Copper Clean", false), "Copper Clean Radiator");
  assertEquals(displayName("Cars", "", true), "Cars");
});

Deno.test("ferrous is per ton, non-ferrous per pound, unpriced items are skipped", () => {
  const html = `<div class="ptp-design4-pricingtable" id="ptp-2887">${card("Shred", '<span class="ptp-design4-currency">$</span> <span>195</span>', "")}</div>
  <div class="ptp-design4-pricingtable" id="ptp-2858">${card("Cans", '<span class="ptp-design4-currency"></span> <span>51¢</span>', "Aluminum")}${card("Mystery", "<span>call us</span>", "Aluminum")}</div>`;
  const items = parsePriceList(html);
  assertEquals(items.map((i) => [i.code, i.name, i.unit, i.price]), [
    ["MW-FE-SHRED", "Shred", "$/ton", 195],
    ["MW-ALUMINUM-CANS", "Aluminum Cans", "$/lb", 0.51],
  ]);
});
