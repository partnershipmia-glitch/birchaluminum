import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Field } from "./ui";

describe("marketplace field accessibility", () => {
  it("connects the public-contact warning to its required input", () => {
    const html = renderToStaticMarkup(<Field label="Contact email" required hint="Shown publicly on the listing."><input type="email" /></Field>);
    const id = html.match(/<p id="([^"]+)"/)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`aria-describedby="${id}"`);
    expect(html).toContain('aria-required="true"');
    expect(html).toContain('<span aria-hidden="true"> *</span>');
    // Server-side validation remains authoritative; do not change native submission behavior.
    expect(html).not.toMatch(/<input[^>]*\srequired=/);
  });

  it("preserves existing descriptions and uses unique hint IDs", () => {
    const html = renderToStaticMarkup(<><Field label="Quantity" hint="Specify pounds."><input aria-describedby="quantity-error" /></Field><Field label="City" hint="Receiving city."><input /></Field></>);
    const ids = [...html.matchAll(/<p id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    expect(html).toContain(`aria-describedby="quantity-error ${ids[0]}"`);
    expect(html).not.toContain("aria-required");
  });

  it("supports selects and textareas without changing their values", () => {
    const html = renderToStaticMarkup(<><Field label="State" required><select defaultValue="AL"><option>AL</option></select></Field><Field label="Specifications" hint="No confidential details."><textarea defaultValue="356" required /></Field></>);
    expect(html.match(/aria-required="true"/g)).toHaveLength(2);
    expect(html).toContain('<option selected="">AL</option>');
    expect(html).toContain('>356</textarea>');
  });

  it("leaves grouped controls unchanged and preserves explicit ARIA", () => {
    const html = renderToStaticMarkup(<><Field label="Eligibility" required><div><input type="checkbox" aria-label="US business" /></div></Field><Field label="Optional" required><input aria-required="false" /></Field></>);
    expect(html).toContain('<div><input type="checkbox" aria-label="US business"/></div>');
    expect(html).toContain('aria-required="false"');
    expect(html).not.toContain("aria-describedby");
  });
});
