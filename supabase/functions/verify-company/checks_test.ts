import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { assess, normName, normPhone, websiteHost } from "./checks.ts";

const base = { legal_name: "Acme Metals LLC", city: "Decatur", state: "AL", zip: "35601", website: "https://www.acmemetals.com", business_email: "buy@acmemetals.com", phone: "(256) 555-0100" };
const ok = { emailConfirmed: true, websiteReachable: true, zip: { found: true, state: "AL", places: ["Decatur"] }, duplicates: [] };

Deno.test("a consistent U.S. application only carries the manual-review flags", () => {
  const r = assess(base, ok);
  assertEquals(r.flags, ["Company registration not checked automatically — confirm on the state registry"]);
});

Deno.test("ZIP in another state, free email and duplicates are flagged", () => {
  const r = assess({ ...base, business_email: "acme@gmail.com" }, { ...ok, zip: { found: true, state: "TX", places: ["Dallas"] }, duplicates: ["phone number"] });
  assert(r.flags.includes("ZIP code belongs to TX, not AL"));
  assert(r.flags.includes("Business email uses a free email provider"));
  assert(r.flags.includes("Possible duplicate application: same phone number"));
});

Deno.test("non-U.S. ZIP and mismatched email domain are flagged", () => {
  const r = assess({ ...base, business_email: "x@other.com" }, { ...ok, zip: { found: false } });
  assert(r.flags.includes("ZIP code is not a valid U.S. ZIP code"));
  assert(r.flags.includes("Business email domain does not match the company website"));
});

Deno.test("normalisers used for duplicate detection", () => {
  assertEquals(normName("ACME Metals, L.L.C."), normName("Acme Metals"));
  assertEquals(normPhone("+1 (256) 555-0100"), "2565550100");
  assertEquals(websiteHost("www.Acme.com/about"), "acme.com");
});
