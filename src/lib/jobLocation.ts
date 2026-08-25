// Parse the free-text `location` string an ATS returns into a coarse country +
// remote signal. There is no structured location in the source data, so this is
// best-effort. Default feed filter is USA, so the key output is `isUS`.

export interface ParsedLocation {
  country: 'US' | 'Other' | 'Unknown'
  isUS: boolean
  remote: boolean
}

const US_STATES = new Set([
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS',
  'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY',
  'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV',
  'WI', 'WY', 'DC',
])

// Common US metros that often appear without a state suffix.
const US_CITIES = [
  'new york', 'san francisco', 'seattle', 'boston', 'austin', 'chicago', 'los angeles', 'denver',
  'atlanta', 'washington', 'bay area', 'silicon valley', 'palo alto', 'mountain view', 'sunnyvale',
  'san jose', 'san diego', 'dallas', 'houston', 'miami', 'philadelphia', 'portland', 'nyc', 'sf',
]

const NON_US_HINTS = [
  'united kingdom', ' uk', 'london', 'canada', 'toronto', 'vancouver', 'india', 'bengaluru',
  'bangalore', 'hyderabad', 'pune', 'gurgaon', 'germany', 'berlin', 'munich', 'france', 'paris',
  'ireland', 'dublin', 'netherlands', 'amsterdam', 'singapore', 'australia', 'sydney', 'tokyo',
  'japan', 'israel', 'tel aviv', 'poland', 'spain', 'brazil', 'mexico', 'remote - emea',
  'remote - eu', 'remote (uk', 'remote - india',
]

export function parseLocation(location: string): ParsedLocation {
  const raw = (location || '').trim()
  const loc = raw.toLowerCase()
  const remote = /\bremote\b|work from home|wfh|distributed/.test(loc)

  if (!raw) return { country: 'Unknown', isUS: false, remote }

  // Explicit US markers first.
  if (/\b(united states|u\.s\.a?\.?|usa)\b/.test(loc) || /remote\s*[-–]?\s*(us|usa|u\.s\.)\b/.test(loc)) {
    return { country: 'US', isUS: true, remote }
  }

  // Non-US hints (check before city/state heuristics to avoid false positives).
  if (NON_US_HINTS.some(h => loc.includes(h))) {
    return { country: 'Other', isUS: false, remote }
  }

  // "City, ST" pattern with a real US state abbreviation.
  const stateMatch = raw.match(/,\s*([A-Za-z]{2})\b/)
  if (stateMatch && US_STATES.has(stateMatch[1].toUpperCase())) {
    return { country: 'US', isUS: true, remote }
  }

  // Bare US city name.
  if (US_CITIES.some(c => loc.includes(c))) {
    return { country: 'US', isUS: true, remote }
  }

  // Remote with no country signal → treat as Unknown (not assumed US).
  return { country: 'Unknown', isUS: false, remote }
}
