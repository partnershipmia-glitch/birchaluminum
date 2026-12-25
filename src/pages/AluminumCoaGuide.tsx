import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";

const title = "Aluminum Ingot & Sow COA / Traceability Guide | Birch Aluminum";
const description = "Prepare COA, heat identification and receiving requirements for future 356/380 aluminum ingot or sow supply. A practical buyer qualification guide.";
const url = "https://birchaluminum.com/aluminum-coa-traceability";

const AluminumCoaGuide = () => (
  <div className="min-h-screen bg-background">
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content="article" />
      <script type="application/ld+json">{JSON.stringify({
        "@context": "https://schema.org", "@type": "Article",
        headline: "Aluminum ingot and sow: a buyer’s COA and traceability checklist",
        description, mainEntityOfPage: url, datePublished: "2026-12-02",
        author: { "@type": "Organization", name: "Birch Aluminum", url: "https://birchaluminum.com/" },
        publisher: { "@type": "Organization", name: "Birch Aluminum", url: "https://birchaluminum.com/" },
      })}</script>
    </Helmet>
    <Navigation />
    <main className="container mx-auto max-w-4xl px-5 py-12 sm:px-6 sm:py-16">
      <article className="space-y-8">
        <header>
          <p className="text-minimal text-foreground mb-4">Buyer qualification guide · <time dateTime="2026-12-02">December 2, 2026</time></p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mb-6">Aluminum ingot and sow: a buyer’s COA and traceability checklist</h1>
          <p className="text-muted-foreground leading-relaxed">A Certificate of Analysis (COA) is useful only when its results can be matched to the material received and to your acceptance requirements. Before discussing future 356/380 or custom-chemistry supply, align purchasing, quality and receiving teams on the information below.</p>
          <p className="mt-4 border-l-2 border-brand pl-4 text-sm text-muted-foreground">Birch Aluminum is in development. Heat-level COAs and shipment traceability are planned, not evidence of current production, certification or qualified supply. Final controls and availability remain subject to technical review and process development.</p>
        </header>

        <section aria-labelledby="specification-heading" className="space-y-3">
          <h2 id="specification-heading" className="text-2xl font-bold">1. Name the specification, not just the alloy family</h2>
          <p className="text-muted-foreground leading-relaxed">Provide the exact alloy designation, governing standard and revision, plus any customer-specific chemistry limits. Do not assume a 356/380 family name, an A-prefixed designation or a website reference table is an approved substitute for your purchasing specification. Identify which limits take precedence if documents differ.</p>
        </section>

        <section aria-labelledby="coa-heading" className="space-y-3">
          <h2 id="coa-heading" className="text-2xl font-bold">2. Define what the COA must report</h2>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>Purchase-order reference, exact alloy designation and applicable specification revision.</li>
            <li>Heat or lot identifier, sampling basis and analysis date.</li>
            <li>Required elements, measured results, units and acceptance limits; identify any required reporting precision.</li>
            <li>Requested test methods, laboratory requirements and approval or sign-off fields.</li>
          </ul>
          <p className="text-muted-foreground leading-relaxed">Chemistry results alone do not establish every melt-quality or finished-casting requirement. List any additional tests, sampling frequency and acceptance criteria separately; ask what can be supported during qualification rather than assuming it is included.</p>
        </section>

        <section aria-labelledby="traceability-heading" className="space-y-3">
          <h2 id="traceability-heading" className="text-2xl font-bold">3. Connect the report to the shipment</h2>
          <p className="text-muted-foreground leading-relaxed">Specify how heat or lot IDs should appear on ingots, sows, bundles or shipment documents. Explain whether your receiving process permits multiple heats in one delivery and how each must be segregated and identified. Request a clear relationship between COA, packing list and the material labels your team will check on arrival.</p>
        </section>

        <section aria-labelledby="receiving-heading" className="space-y-3">
          <h2 id="receiving-heading" className="text-2xl font-bold">4. Agree the receiving and exception process</h2>
          <p className="text-muted-foreground leading-relaxed">Include your delivery destination, furnace handling limits, packaging needs and document-delivery timing. Describe incoming inspection, who reviews discrepancies and when material is held for clarification. Agree how missing labels, incomplete reports or disputed test results should be handled before a shipment is accepted.</p>
          <h3 className="pt-2 text-lg font-bold">Ingot or sow? Include a receiving brief with your RFQ</h3>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>State acceptable piece weight and dimensions, bundle or pallet limits, and the handling equipment and furnace opening constraints your team has approved.</li>
            <li>Separate monthly consumption from the requested weight per delivery. Include units, delivery city/state or ZIP code, unloading arrangements and appointment requirements.</li>
            <li>Identify who would arrange freight and which delivery terms need agreement. For an Alabama delivery, name the actual receiving location rather than assuming a statewide freight basis.</li>
          </ul>
          <p className="text-sm text-muted-foreground">These are buyer requirements for a future-supply discussion, not confirmation that Birch can provide a particular format, freight service or delivery date. Confirm technical fit and logistics before treating an inquiry as an order.</p>
        </section>

        <section aria-labelledby="inquiry-guide-heading" className="border border-border bg-secondary p-6 space-y-4">
          <h2 id="inquiry-guide-heading" className="text-2xl font-bold">Use this outline in a future-supply inquiry</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">Alloy / standard / revision; custom limits; ingot or sow format; monthly consumption with units; delivery destination and requested timing; required COA fields; heat-labeling rules; qualification tests and receiving constraints.</p>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <h3 className="font-bold">Public buy request</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Share only non-confidential information: target alloy family, ingot or sow format, approximate monthly volume with units, delivery region and qualification needs. State that you are evaluating future supply; do not imply that Birch has accepted an order or confirmed availability.</p>
            </div>
            <div className="space-y-2">
              <h3 className="font-bold">Controlled technical review</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Keep proprietary chemistry limits, customer drawings, controlled specifications and sensitive receiving details out of public descriptions and photos. Agree an appropriate confidential channel before sharing them. A public listing is not a substitute for technical qualification or an agreed supply contract.</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Marketplace businesses and listings require administrator review before publication. A buy request is an expression of purchasing interest, not a Birch quotation.</p>
          <div className="flex flex-wrap gap-4 text-sm font-bold">
            <Link to="/marketplace/account" className="underline underline-offset-4">Prepare a marketplace buy request</Link>
            <Link to="/marketplace" className="underline underline-offset-4">Browse the Marketplace</Link>
            <Link to="/#products" className="underline underline-offset-4">Review planned 356/380 products</Link>
            <Link to="/industry-monitor" className="underline underline-offset-4">Explore market context</Link>
          </div>
          <p className="text-xs text-muted-foreground">This guide is a discussion aid, not a certified product specification, COA, price quotation or supply commitment.</p>
        </section>
      </article>
    </main>
    <Footer />
  </div>
);

export default AluminumCoaGuide;
