// Midwest Metals imports do not yet establish currency, source quote date or reuse rights.
// Keep stored history intact, but withhold numeric publication until these gates are verified.
type PriceSource = { code: string; source_url: string | null; source: string };
export const isUnverifiedMidwestPrice = (commodity: PriceSource): boolean =>
  commodity.code.startsWith("MW-") ||
  /midwestmetals\.ca/i.test(commodity.source_url ?? "") ||
  /midwest metals/i.test(commodity.source);

export const MIDWEST_PRICE_NOTICE = "Midwest Metals (Creemore, Ontario): numeric quotes are unavailable pending verification of currency, the source’s quote date and reuse permission. Collection time is not the quote date. This local Canadian yard source is not the U.S. Midwest aluminum premium or an Alabama benchmark. Not a Birch offer.";
