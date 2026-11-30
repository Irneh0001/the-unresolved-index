import { sources } from "./sources.js";
import { claims } from "./claims.js";

const topicByClaim = new Map(claims.map(claim => [claim.id, claim.topic_id]));

/*
 * Every MVP topic has at least one discovery endpoint.  Federal Register
 * search feeds are used for topics where an agency-specific RSS feed is not
 * stable or does not exist; they are official, append-only publication feeds
 * and are narrowed with title filters below.
 */
const feedOverrides = {
  "src-cbp-stats": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=immigration",
  "src-cbo-outlook-2025": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=budget%20deficit%20debt",
  "src-birthright-citizenship-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=birthright%20citizenship",
  "src-epstein-accountability-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=epstein",
  "src-ukraine-russia-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=ukraine%20russia",
  "src-israel-gaza-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=israel%20gaza",
  "src-china-taiwan-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=china%20taiwan",
  "src-tariffs-trade-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=tariff%20trade",
  "src-social-security-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=social%20security",
  "src-medicaid-financing-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=medicaid",
  "src-government-restructuring-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=federal%20government%20reorganization",
  "src-abortion-policy-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=abortion",
  "src-housing-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=housing%20affordability",
  "src-election-rules-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=election%20administration",
  "src-law-enforcement-independence-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=law%20enforcement",
  "src-ftc-ai-comply": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=artificial%20intelligence",
  "src-big-tech-anchor": "https://www.federalregister.gov/documents/search.atom?conditions%5Bterm%5D=technology%20competition",
  "src-energy-grid-anchor": "https://www.eia.gov/rss/press_rss.xml",
  "src-fertility-anchor": "https://www.census.gov/newsroom/press-releases/by-year.xml",
  "src-iran-un-ceasefire-20260615": "https://news.un.org/feed/subscribe/en/news/all/rss.xml"
};

const feedFilters = {
  "src-cbp-stats": ["immigration", "border", "asylum", "customs"],
  "src-cbo-outlook-2025": ["budget", "deficit", "debt", "fiscal"],
  "src-birthright-citizenship-anchor": ["birthright", "citizenship", "nationality"],
  "src-epstein-accountability-anchor": ["epstein", "sex trafficking", "records disclosure"],
  "src-ukraine-russia-anchor": ["ukraine", "russia", "security assistance", "sanctions"],
  "src-israel-gaza-anchor": ["israel", "gaza", "palestinian", "middle east"],
  "src-china-taiwan-anchor": ["china", "taiwan", "indo-pacific"],
  "src-tariffs-trade-anchor": ["tariff", "trade", "export", "import", "customs", "commerce", "agreement"],
  "src-social-security-anchor": ["social security", "retirement", "old-age", "disability insurance"],
  "src-medicaid-financing-anchor": ["medicaid", "chip", "healthcare", "health care"],
  "src-government-restructuring-anchor": ["reorganization", "reorganization plan", "federal government", "agency"],
  "src-abortion-policy-anchor": ["abortion", "reproductive", "pregnancy"],
  "src-housing-anchor": ["housing", "affordable housing", "mortgage", "rental"],
  "src-election-rules-anchor": ["election", "voting", "ballot", "campaign"],
  "src-law-enforcement-independence-anchor": ["justice department", "fbi", "inspector general", "law enforcement", "prosecut", "oversight", "misconduct", "independence"],
  "src-ftc-ai-comply": ["artificial intelligence", "ai", "machine learning", "automated decision", "algorithmic"],
  "src-big-tech-anchor": ["technology", "digital advertising", "semiconductor", "software", "cloud", "technology platform", "social media", "search engine", "online platform", "competition"],
  "src-energy-grid-anchor": ["electricity", "grid", "power", "natural gas", "energy outlook", "data center"],
  "src-fertility-anchor": ["population", "birth", "fertility", "demographic", "migration"],
  "src-iran-un-ceasefire-20260615": ["iran", "nuclear", "hormuz", "ceasefire", "sanctions", "iaea", "conflict", "negotiation"]
};

const cadenceByDomain = {
  Geopolitics: 6,
  Governance: 24,
  "Law & rights": 24,
  Economy: 72,
  Technology: 24,
  Society: 720
};

export const sourceRegistry = sources.map(source => ({
  ...source,
  topic_id: source.topic_id ?? source.supports_claims.map(id => topicByClaim.get(id)).find(Boolean) ?? null,
  enabled: source.enabled ?? true,
  access_method: source.access_method ?? "manual_review",
  feed_url: source.feed_url ?? feedOverrides[source.id] ?? null,
  cadence_hours: source.cadence_hours ?? cadenceByDomain[source.domains?.[0]] ?? 168,
  last_checked_at: source.last_checked_at ?? null,
  next_check_at: source.next_check_at ?? null,
  filter_keywords: feedFilters[source.id] ?? null
}));

export function dueSources(now = new Date()) {
  const at = now.getTime();
  return sourceRegistry.filter(source => {
    if (!source.enabled) return false;
    if (!source.next_check_at) return true;
    return new Date(source.next_check_at).getTime() <= at;
  });
}

export function nextCheckAt(source, checkedAt = new Date()) {
  return new Date(new Date(checkedAt).getTime() + source.cadence_hours * 3600000).toISOString();
}

export function matchesSourceFilter(source, item) {
  const keywords = source.filter_keywords;
  if (!keywords?.length) return true;
  const text = String(item.title ?? "").toLowerCase();
  return keywords.some(keyword => text.includes(keyword));
}
