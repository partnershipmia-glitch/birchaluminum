import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { z } from "zod";
import { Helmet } from "react-helmet-async";
import TopBar from "@/components/TopBar";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { commercialInquiryUrl, defaultEmailInquiryUrl } from "@/lib/links";
import sowsBg from "@/assets/sows-warehouse.png.asset.json";

const title = "Birch Aluminum | Secondary Aluminum Ingot & Sow — 356 / 380 Alloys";
const description =
  "Discuss planned 356 and 380 secondary aluminum ingot and sow supply from Alabama. Share target chemistry, monthly volume, delivery and COA requirements.";


const alloys = [
  {
    name: "356",
    note: "Primary use: sand and permanent mold castings, automotive and structural components.",
    rowHeader: "Element",
    rows: [
      ["Si", "6.5 – 7.5"],
      ["Fe", "0.15 max"],
      ["Cu", "0.25 max"],
      ["Mn", "0.35 max"],
      ["Mg", "0.25 – 0.45"],
      ["Zn", "0.35 max"],
      ["Ti", "0.25 max"],
    ],
  },
  {
    name: "380",
    note: "Primary use: high-pressure die casting, thin-wall and complex automotive components.",
    rowHeader: "Element",
    rows: [
      ["Si", "7.5 – 9.5"],
      ["Fe", "1.0 max"],
      ["Cu", "3.0 – 4.0"],
      ["Mn", "0.50 max"],
      ["Mg", "0.10 max"],
      ["Zn", "2.9 max"],
      ["Ni", "0.50 max"],
    ],
  },
];

const forms = [
  {
    name: "Ingot",
    body: "Planned for foundries and die casters. Include target ingot weight, bundle size and handling requirements in your inquiry; final formats are subject to technical review.",
  },
  {
    name: "Sow",
    body: "Planned for higher-volume remelt operations. Share sow dimensions, furnace handling limits and monthly consumption to discuss a suitable future format.",
  },
];

const quality = [
  {
    title: "Chemistry control",
    body: "Planned chemistry control includes spectrochemical analysis. Submit your governing alloy specification and element limits for technical review.",
  },
  {
    title: "Melt quality",
    body: "Discuss required melt-quality tests, acceptance limits, degassing and filtration requirements during qualification. Final controls remain subject to process development.",
  },
  {
    title: "Certification",
    body: "Heat-level Certificates of Analysis are planned for future supply. Include required test methods, reporting fields and acceptance criteria in your inquiry.",
  },
  {
    title: "Traceability",
    body: "Heat identification and shipment traceability are planned. Share lot-labeling, receiving and documentation requirements for qualification review.",
  },
];

const logistics = [
  { label: "Planned location", value: "Decatur, Alabama" },
  { label: "Delivery planning", value: "Share destination and truckload requirements" },
  { label: "Packaging review", value: "Specify bundle, pallet or bulk handling needs" },
  { label: "Future terms", value: "Subject to alloy, monthly volume and qualification" },
];

const buyerQuestions = [
  {
    question: "Can I order 356 or 380 aluminum ingots and sows now?",
    answer: "Birch Aluminum is in development. We welcome future-supply qualification discussions, not orders for confirmed inventory. Production availability, shipment timing, pricing and final formats are not confirmed; submitting an inquiry is not a supply commitment.",
  },
  {
    question: "What should I include in a custom-alloy RFQ?",
    answer: "Identify the exact alloy designation, governing standard and revision, plus any customer-specific chemistry limits. Include monthly consumption in lb/month, ingot or sow format, handling limits, required COA fields and qualification tests. A 356 or 380 family name alone is not a complete purchasing specification.",
  },
  {
    question: "What delivery details help assess future Alabama supply?",
    answer: "Provide the destination city, state and country; expected delivery frequency; quantity per delivery with units; unloading equipment and receiving restrictions. Identify whether you need delivered freight or buyer-arranged pickup. Routes, freight costs, packaging and delivery schedules require review; no current shipping service is implied.",
  },
  {
    question: "Can Birch quote from a scrap price or a Midwest market indicator?",
    answer: "Market indicators are context, not Birch quotations. Scrap grade, location, currency, units and source date matter; a US Midwest aluminum premium is an add-on, not a total metal price. Any future quote would require review of the alloy, volume, qualification, delivery and agreed pricing basis.",
  },
];

const TYPES = [
  "Future aluminum supply",
  "Sell aluminum scrap",
  "Investor / strategic partner",
  "Equipment / technology partner",
  "Other",
] as const;

const BUYER_MATERIALS = ["A356 ingot", "A356 sow", "A380 ingot", "A380 sow", "Secondary aluminum ingot", "Secondary aluminum sow", "Custom chemistry", "Other"];
const SCRAP_MATERIALS = ["Aluminum wheels", "Cast aluminum scrap", "Clean aluminum scrap", "Extrusion (6063)", "Old sheet", "UBC / cans", "Zorba", "Other"];
const GENERAL_MATERIALS = ["Not applicable", ...BUYER_MATERIALS.slice(0, 6), "Aluminum scrap", "Other"];

const schema = z.object({
  company: z.string().trim().min(1, "Company is required").max(120),
  name: z.string().trim().min(1, "Contact name is required").max(100),
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.string().trim().max(40),
  website: z.string().trim().max(200),
  type: z.string(),
  material: z.string(),
  volume: z.string().trim().max(60),
  region: z.string().trim().max(120),
  contactTime: z.string().trim().max(80),
  message: z.string().trim().min(1, "Please add details or specification").max(2000),
});

const labelCls = "bg-background px-3 pt-3 text-[11px] uppercase tracking-wider text-muted-foreground font-semibold block";

const Field = ({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) => (
    <label className={`bg-background flex flex-col ${wide ? "sm:col-span-2" : ""}`}>
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );


const InquirySection = ({ initialType }: { initialType: string }) => {
  const [form, setForm] = useState({
    company: "", name: "", email: "", phone: "", website: "",
    type: initialType, material: "", volume: "", region: "", contactTime: "", message: "",
  });
  const [error, setError] = useState("");
  const [invalidField, setInvalidField] = useState("");
  const [preparedDraft, setPreparedDraft] = useState<string | null>(null);

  useEffect(() => setForm((f) => ({ ...f, type: initialType, material: "" })), [initialType]);

  const isBuyer = form.type === TYPES[0];
  const isScrap = form.type === TYPES[1];
  const materials = isBuyer ? BUYER_MATERIALS : isScrap ? SCRAP_MATERIALS : GENERAL_MATERIALS;
  const material = form.material || materials[0];

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value, ...(k === "type" ? { material: "" } : {}) }));

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const showError = (field: string, message: string) => {
      setInvalidField(field);
      setError(message);
      const input = e.currentTarget.elements.namedItem(field);
      if (input instanceof HTMLElement) input.focus();
    };
    const r = schema.safeParse({ ...form, material });
    if (!r.success) {
      const issue = r.error.issues[0];
      return showError(String(issue.path[0]), issue.message);
    }
    if ((isBuyer || isScrap) && !form.volume.trim()) return showError("volume", "Monthly volume is required");
    setError("");
    setInvalidField("");
    const draft = commercialInquiryUrl(r.data as Record<string, string>);
    setPreparedDraft(draft);
    window.open(draft, "_blank", "noopener,noreferrer");
  };

  const inputCls =
    "w-full bg-background border-0 px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-inset focus:ring-brand transition";
  const fieldProps = (name: string) => ({
    name,
    "aria-invalid": invalidField === name || undefined,
    "aria-describedby": invalidField === name ? "inquiry-error" : undefined,
  });
  return (
    <section id="inquiry" className="section-padding bg-secondary scroll-mt-20">
      <div className="container mx-auto px-5 sm:px-6">
        <p className="text-minimal text-foreground !font-bold mb-4">Commercial Inquiry</p>
        <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold tracking-tight mb-4">
          Buyers, scrap suppliers <span className="text-brand">and partners.</span>
        </h2>
        <p className="text-muted-foreground max-w-2xl leading-relaxed mb-10">
          Choose your inquiry type. For special orders, include the target chemistry; for scrap, describe
          material, condition and available volume.
        </p>

        {preparedDraft ? (
          <div role="status" aria-live="polite" className="max-w-3xl border border-border bg-background p-8 sm:p-10">
            <span className="block h-2.5 w-10 bg-brand mb-5" />
            <p className="text-xl sm:text-2xl font-bold mb-3">
              Inquiry prepared — not sent yet.
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              Review the draft and press Send in your email app to deliver it to Birch Aluminum.
              If the Gmail tab did not open or you do not use Gmail, choose an option below.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <a href={preparedDraft} target="_blank" rel="noopener noreferrer" className="text-sm font-bold underline underline-offset-4">
                Open draft in Gmail
              </a>
              <a href={defaultEmailInquiryUrl(preparedDraft)} className="text-sm font-bold underline underline-offset-4">
                Use my default email app
              </a>
            </div>
            <p className="text-sm text-muted-foreground mb-6 break-words">
              No email app configured? Email your requirements directly to BirchFamilyLLCFL@gmail.com.
              This form does not confirm production availability, pricing, or a supply commitment.
            </p>
            <button onClick={() => setPreparedDraft(null)} className="text-sm font-bold underline underline-offset-4">
              Edit inquiry details
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid sm:grid-cols-2 gap-px bg-border border border-border max-w-3xl">
            <Field label="Inquiry type *" wide>
              <select className={inputCls} value={form.type} onChange={set("type")}>
                {TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Company name *"><input {...fieldProps("company")} required autoComplete="organization" className={inputCls} value={form.company} onChange={set("company")} maxLength={120} /></Field>
            <Field label="Contact name *"><input {...fieldProps("name")} required autoComplete="name" className={inputCls} value={form.name} onChange={set("name")} maxLength={100} /></Field>
            <Field label="Email *"><input {...fieldProps("email")} required autoComplete="email" type="email" className={inputCls} value={form.email} onChange={set("email")} maxLength={255} /></Field>
            <Field label="Phone"><input {...fieldProps("phone")} type="tel" autoComplete="tel" className={inputCls} value={form.phone} onChange={set("phone")} maxLength={40} /></Field>
            <Field label="Company website"><input {...fieldProps("website")} autoComplete="url" className={inputCls} value={form.website} onChange={set("website")} maxLength={200} placeholder="https://" /></Field>
            <Field label={isScrap ? "Scrap category *" : "Material or product interest *"}>
              <select className={inputCls} value={material} onChange={set("material")}>
                {materials.map((m) => <option key={m}>{m}</option>)}
              </select>
            </Field>
            <Field label={`Monthly volume, lb/month${isBuyer || isScrap ? " *" : ""}`}>
              <input {...fieldProps("volume")} required={isBuyer || isScrap} className={inputCls} value={form.volume} onChange={set("volume")} maxLength={60} placeholder="Quantity or range in lb/month" />
            </Field>
            <Field label={isScrap ? "Shipping location" : "Delivery region / location"}>
              <input {...fieldProps("region")} className={inputCls} value={form.region} onChange={set("region")} maxLength={120} placeholder="City, state / province and country" />
            </Field>
            <Field label={isBuyer ? "Specification / chemistry and requirements *" : isScrap ? "Material description, condition, current buyers *" : "Message *"} wide>
              <textarea {...fieldProps("message")} required rows={5} className={`${inputCls} resize-y`} value={form.message} onChange={set("message")} maxLength={2000} />
              {isBuyer && <p className="px-3 pb-3 text-xs text-muted-foreground">Include exact 356 / 380 designation or custom chemistry and standard revision; ingot / sow weight and handling limits; required COA fields and heat traceability; delivery schedule and qualification needs. Do not include confidential drawings in this initial inquiry.</p>}
            </Field>
            <Field label="Best time to contact" wide>
              <input className={inputCls} value={form.contactTime} onChange={set("contactTime")} maxLength={80} />
            </Field>
            <div className="sm:col-span-2 bg-background px-3 py-3 text-xs text-muted-foreground">
              Birch Aluminum uses submitted information only to evaluate qualified commercial, supplier, and investor inquiries.
              <p className="mt-2">Opens an email draft; nothing is sent automatically. Review and send it in your email app.</p>
              {error && <p id="inquiry-error" role="alert" className="mt-2 text-sm text-foreground font-bold">⚠ {error}</p>}
            </div>
            <button type="submit" className="sm:col-span-2 bg-brand text-primary font-bold uppercase tracking-wider text-sm py-4 hover:opacity-90 transition-opacity">
              Prepare Inquiry Email
            </button>
          </form>
        )}
      </div>
    </section>
  );
};

const Index = () => {
  const { search, hash } = useLocation();
  const [initialType, setInitialType] = useState<string>(
    new URLSearchParams(search).get("type") === "scrap" ? TYPES[1] : TYPES[0]
  );
  useEffect(() => {
    setInitialType(new URLSearchParams(search).get("type") === "scrap" ? TYPES[1] : TYPES[0]);
    if (hash === "#inquiry" || hash === "#products") {
      const timeout = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" }), 50);
      return () => clearTimeout(timeout);
    }
  }, [search, hash]);
  const go = (t: string) => {
    setInitialType(t);
    document.getElementById("inquiry")?.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <div className="min-h-screen">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href="https://birchaluminum.com/" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content="https://birchaluminum.com/" />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: buyerQuestions.map(({ question, answer }) => ({
            "@type": "Question", name: question,
            acceptedAnswer: { "@type": "Answer", text: answer },
          })),
        })}</script>
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
      </Helmet>
      <TopBar />
      <Navigation />
      <main>
        {/* Hero */}
        <section className="relative bg-primary text-primary-foreground py-16 md:py-32 overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0 opacity-25 bg-cover bg-center"
            style={{ backgroundImage: `url(${sowsBg.url})` }}
            aria-hidden
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b md:bg-gradient-to-r from-primary via-primary/90 to-primary/60" aria-hidden />

          <div className="container mx-auto px-5 sm:px-6 relative">
            <div className="max-w-5xl">
              <p className="text-minimal text-brand mb-6">Birch Aluminum · Decatur, Alabama</p>

              <h1 className="text-[2rem] leading-[1.08] sm:text-5xl lg:text-7xl font-bold tracking-tight mb-6">
                Aluminum
                <br className="hidden sm:block" />{" "}
                <span className="text-brand">Ingot & Sow.</span>
              </h1>
              <p className="max-w-2xl text-primary-foreground/80 leading-relaxed">
                Planned secondary aluminum supply in 356 and 380 alloy families for foundries,
                die casters and remelt buyers. Birch Aluminum is in development; current production
                and shipment availability are not confirmed. Discuss target chemistry, monthly volume
                and delivery requirements for future supply.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 mt-8">
                <button onClick={() => go(TYPES[0])} className="bg-brand text-primary font-bold uppercase tracking-wider text-sm px-6 py-4 hover:opacity-90 transition-opacity text-left">
                  Discuss Future Supply / Specifications
                  <span className="block text-[11px] normal-case tracking-normal font-medium opacity-80">For aluminum buyers</span>
                </button>
                <button onClick={() => go(TYPES[1])} className="border border-primary-foreground/40 text-primary-foreground font-bold uppercase tracking-wider text-sm px-6 py-4 hover:border-brand hover:text-brand transition-colors text-left">
                  Submit Scrap Proposal
                  <span className="block text-[11px] normal-case tracking-normal font-medium opacity-70">For scrap suppliers</span>
                </button>
              </div>

            </div>
          </div>
        </section>

        {/* Products */}
        <section id="products" className="section-padding bg-background">
          <div className="container mx-auto px-5 sm:px-6">
            <p className="text-minimal text-foreground !font-bold mb-4">Products</p>
            <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold tracking-tight mb-10">
              <span className="text-brand">356 and 380 alloys.</span> Planned ingot and sow supply.
            </h2>

            <div className="grid sm:grid-cols-2 gap-px bg-border border border-border mb-10">
              {forms.map((f) => (
                <div key={f.name} className="bg-background p-6 sm:p-10">
                  <h3 className="text-2xl sm:text-3xl font-bold text-brand mb-3">{f.name}</h3>
                  <p className="text-muted-foreground leading-relaxed">{f.body}</p>
                </div>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-px bg-border border border-border">
              {alloys.map((a) => (
                <div key={a.name} className="bg-background p-6 sm:p-8">
                  <h3 className="text-xl font-bold mb-1">
                    Alloy <span className="text-brand">{a.name}</span>
                  </h3>
                  <p className="text-sm text-muted-foreground mb-5">{a.note}</p>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left">
                        <th className="py-2 pr-4 font-semibold uppercase tracking-wider text-xs text-muted-foreground">{a.rowHeader}</th>
                        <th className="py-2 font-semibold uppercase tracking-wider text-xs text-muted-foreground">Composition, %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {a.rows.map(([el, val]) => (
                        <tr key={el} className="border-b border-border/60">
                          <td className="py-2 pr-4 font-bold text-foreground !font-bold">{el}</td>
                          <td className="py-2 text-muted-foreground">{val}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="text-xs text-muted-foreground mt-4">
                    Reference chemistry only, not a certified Birch product specification.
                    Identify the exact alloy designation, governing standard and revision in your inquiry.
                    Custom chemistry is subject to technical review and monthly volume.
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Quality */}
        <section id="quality" className="section-padding bg-secondary">
          <div className="container mx-auto px-5 sm:px-6">
            <p className="text-minimal text-foreground !font-bold mb-4">Quality Control</p>
            <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold tracking-tight mb-10">
              Planned quality documentation. <span className="text-brand">Buyer qualification first.</span>
            </h2>

            <div className="grid sm:grid-cols-2 gap-px bg-border border border-border">
              {quality.map((q) => (
                <div key={q.title} className="bg-background p-6 sm:p-8">
                  <h3 className="font-bold uppercase tracking-wider text-sm mb-3 flex items-center gap-2">
                    <span className="h-2.5 w-2.5 bg-brand flex-shrink-0" />
                    {q.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">{q.body}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
              Preparing a purchasing specification?{" "}
              <Link to="/aluminum-coa-traceability" className="font-bold text-foreground underline underline-offset-4">
                Use the buyer’s COA and heat-traceability checklist
              </Link>{" "}
              to define documentation and receiving requirements for future ingot or sow supply.
            </p>
          </div>
        </section>

        {/* Logistics */}
        <section className="section-padding bg-background">
          <div className="container mx-auto px-5 sm:px-6">
            <p className="text-minimal text-foreground !font-bold mb-4">Supply & Logistics</p>
            <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold tracking-tight mb-10">
              Planned production in Alabama. <span className="text-brand">Discuss your delivery needs.</span>
            </h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border">
              {logistics.map((l) => (
                <div key={l.label} className="bg-background p-6 sm:p-8">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{l.label}</p>
                  <p className="text-lg font-bold leading-snug">{l.value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="buyer-faq-heading" className="section-padding bg-background border-t border-border">
          <div className="container mx-auto px-5 sm:px-6 max-w-4xl">
            <p className="text-minimal text-foreground !font-bold mb-4">Before you inquire</p>
            <h2 id="buyer-faq-heading" className="text-2xl sm:text-3xl font-bold tracking-tight mb-8">Future aluminum supply: buyer questions</h2>
            <div className="space-y-8">
              {buyerQuestions.map(({ question, answer }) => (
                <section key={question}>
                  <h3 className="text-lg font-bold mb-2">{question}</h3>
                  <p className="text-muted-foreground leading-relaxed">{answer}</p>
                </section>
              ))}
            </div>
            <nav aria-label="Buyer qualification resources" className="mt-8 flex flex-wrap gap-x-6 gap-y-4 text-sm font-bold">
              <Link to="/industry-monitor" className="underline underline-offset-4">Review market context</Link>
              <Link to="/aluminum-coa-traceability" className="underline underline-offset-4">Prepare COA and traceability requirements</Link>
              <Link to="/#inquiry" className="underline underline-offset-4">Prepare a future-supply RFQ</Link>
            </nav>
          </div>
        </section>

        <InquirySection initialType={initialType} />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
