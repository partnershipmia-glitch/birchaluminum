// Pure risk assessment for a marketplace business application. Network lookups are passed in.
export type CompanyInput = {
  legal_name: string; city: string; state: string; zip: string;
  website: string | null; business_email: string; phone: string;
};
export type Lookups = {
  emailConfirmed: boolean;
  websiteReachable: boolean | null; // null = no website given
  zip: { found: boolean; state?: string; places?: string[] } | null; // null = lookup unavailable
  duplicates: string[]; // which fields match another application
};

const FREE_MAIL = new Set(["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "aol.com", "icloud.com", "proton.me", "protonmail.com", "live.com", "msn.com", "mail.com", "gmx.com", "yandex.com", "mail.ru"]);

export const emailDomain = (email: string) => email.trim().toLowerCase().split("@")[1] ?? "";
export const websiteHost = (website: string | null) => {
  if (!website) return "";
  try {
    return new URL(/^https?:\/\//i.test(website) ? website : `https://${website}`).hostname.toLowerCase().replace(/^www\./, "");
  } catch { return ""; }
};
export const normName = (s: string) => s.toLowerCase().replace(/\./g, "").replace(/[^a-z0-9]+/g, " ").replace(/\b(llc|inc|corp|corporation|co|company|ltd|lp|llp)\b/g, "").replace(/\s+/g, " ").trim();
export const normPhone = (s: string) => s.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");

export function assess(c: CompanyInput, l: Lookups) {
  const flags: string[] = [];
  const dom = emailDomain(c.business_email), host = websiteHost(c.website);
  const freeMail = FREE_MAIL.has(dom);
  const emailMatchesWebsite = !!host && (dom === host || dom.endsWith(`.${host}`) || host.endsWith(`.${dom}`));

  if (!l.emailConfirmed) flags.push("Account email not confirmed");
  if (freeMail) flags.push("Business email uses a free email provider");
  if (!host) flags.push("No company website provided");
  else {
    if (l.websiteReachable === false) flags.push("Company website could not be reached");
    if (!freeMail && !emailMatchesWebsite) flags.push("Business email domain does not match the company website");
  }
  if (l.zip === null) flags.push("ZIP code could not be checked automatically");
  else if (!l.zip.found) flags.push("ZIP code is not a valid U.S. ZIP code");
  else {
    if (l.zip.state !== c.state) flags.push(`ZIP code belongs to ${l.zip.state}, not ${c.state}`);
    else if (l.zip.places?.length && !l.zip.places.some((p) => p.toLowerCase() === c.city.trim().toLowerCase())) flags.push("City does not match the ZIP code");
  }
  if (normPhone(c.phone).length !== 10) flags.push("Phone number is not a 10-digit U.S. number");
  for (const d of l.duplicates) flags.push(`Possible duplicate application: same ${d}`);
  flags.push("Company registration not checked automatically — confirm on the state registry");

  return {
    flags,
    checks: {
      email_confirmed: l.emailConfirmed, free_email_provider: freeMail, email_matches_website: emailMatchesWebsite,
      website_reachable: l.websiteReachable, zip_found: l.zip?.found ?? null, zip_state: l.zip?.state ?? null,
      duplicates: l.duplicates,
    },
  };
}
