// Chart colors derived from our tokens, following the dataviz skill.
// Most charts are single-hue green (magnitude = bar length, not color).
// greenRamp3 is a validated ordinal ramp (dataviz --ordinal PASS on #0D1311).
// `categorical` is the skill's validated reference order — for true multi-series only.
// Status colors mirror the --s-* tokens and always ship with a text label.

export const chart = {
  surface: '#0D1311',
  grid: 'rgba(143,163,154,0.12)',
  axis: '#55625B',
  ink: '#E6EDEA',
  inkSoft: '#8FA39A',
  green: '#2FE08A',
  greenDim: '#16A34A',
}

// Validated: strong → weak (light → dark), ΔL gaps OK, light end ≥ 3:1 on surface
export const greenRamp3 = ['#4ADE80', '#16A34A', '#0E7A3A']

// dataviz reference categorical (dark), fixed order — do not cycle
export const categorical = [
  '#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#008300', '#9085e9', '#e66767',
]

export const statusColor: Record<string, string> = {
  'Not contacted': '#64748B',
  Emailed: '#38BDF8',
  'Followed up': '#FBBF24',
  Responded: '#A78BFA',
  Interview: '#2DD4BF',
  Offer: '#4ADE80',
  Declined: '#F87171',
  // co-op statuses
  Saved: '#64748B',
  Applied: '#38BDF8',
  Rejected: '#F87171',
}
