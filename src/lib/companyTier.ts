// Coarse company-size tier from the company name alone (name-only heuristic — we
// only get a name from the public ATS JSON, so this is a curated lookup, not a
// live headcount/funding feed). Buckets: Startup / Mid / Large. Default = Startup
// (most ATS boards belong to smaller, growth-stage companies).

export type CompanyTier = 'Startup' | 'Mid' | 'Large'

// Big Tech + large enterprises / well-known public companies.
const LARGE = new Set([
  'google', 'alphabet', 'meta', 'facebook', 'amazon', 'aws', 'apple', 'microsoft', 'netflix',
  'nvidia', 'intel', 'ibm', 'oracle', 'salesforce', 'adobe', 'sap', 'cisco', 'dell', 'hp',
  'qualcomm', 'broadcom', 'tesla', 'uber', 'lyft', 'airbnb', 'linkedin', 'paypal', 'ebay',
  'walmart', 'target', 'goldman sachs', 'jpmorgan', 'jp morgan', 'morgan stanley', 'visa',
  'mastercard', 'american express', 'capital one', 'deloitte', 'pwc', 'ey', 'kpmg', 'accenture',
  'mckinsey', 'bcg', 'bain', 'boeing', 'lockheed martin', 'raytheon', 'ge', 'siemens', 'bosch',
  'samsung', 'sony', 'twitter', 'x corp', 'snap', 'pinterest', 'spotify', 'block', 'square',
  'servicenow', 'workday', 'vmware', 'atlassian', 'shopify', 'zoom', 'palantir', 'openai',
  'anthropic', 'databricks', 'stripe', 'snowflake', 'reddit', 'doordash', 'instacart', 'coinbase',
])

// Well-funded scale-ups / recognizable mid-size companies.
const MID = new Set([
  'ramp', 'brex', 'plaid', 'gusto', 'notion', 'figma', 'canva', 'gitlab', 'hashicorp', 'datadog',
  'twilio', 'segment', 'cloudflare', 'confluent', 'elastic', 'mongodb', 'okta', 'auth0', 'vercel',
  'netlify', 'retool', 'airtable', 'asana', 'monday', 'miro', 'grammarly', 'discord', 'robinhood',
  'chime', 'affirm', 'wise', 'revolut', 'nubank', 'toast', 'flexport', 'faire', 'rippling', 'deel',
  'scale ai', 'scale', 'hugging face', 'cohere', 'mistral', 'runway', 'wayfair', 'chewy', 'roblox',
  'unity', 'epic games', 'cruise', 'waymo', 'nuro', 'zipline', 'samsara', 'gitkraken', 'sourcegraph',
])

function normalize(name: string): string {
  return name
    .toLowerCase()
    .replace(/[,.]/g, ' ')
    .replace(/\b(inc|llc|ltd|corp|corporation|company|co|technologies|technology|labs|inc's)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function companyTier(company: string): CompanyTier {
  const n = normalize(company)
  if (!n) return 'Startup'
  if (LARGE.has(n)) return 'Large'
  if (MID.has(n)) return 'Mid'
  // token fallback: catch "google llc" → "google", "meta platforms" → "meta"
  const first = n.split(' ')[0]
  if (LARGE.has(first)) return 'Large'
  if (MID.has(first)) return 'Mid'
  return 'Startup'
}

export const COMPANY_TIERS: CompanyTier[] = ['Startup', 'Mid', 'Large']
