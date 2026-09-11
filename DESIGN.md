---
name: TraceOp
description: Neon-green-on-black analytical copilot for the RA/TA and co-op hunt
colors:
  bg-void: "#06090A"
  surface: "#0D1311"
  surface-alt: "#131B18"
  surface-high: "#1B2823"
  ink: "#E6EDEA"
  ink-soft: "#8FA39A"
  ink-muted: "#78857D"
  neon-green: "#2FE08A"
  neon-green-bright: "#5CF0A8"
  neon-green-dim: "#16A34A"
  amber: "#F5B34B"
  danger: "#F2555A"
  danger-alt: "#EF4444"
  success: "#10B981"
  success-bright: "#34D399"
  gold-alt: "#F59E0B"
  gold-bright: "#FCD34D"
  button-ink: "#04120B"
  hero-grad-1: "#08130E"
  hero-grad-2: "#0C1A16"
  hero-grad-3: "#091512"
  avatar-blue: "#2563EB"
  avatar-violet: "#7C3AED"
  avatar-cyan: "#0369A1"
  avatar-green: "#047857"
  avatar-amber: "#B45309"
  avatar-rust: "#C05B20"
  status-emailed: "#38BDF8"
  status-followed: "#FBBF24"
  status-responded: "#A78BFA"
  status-interview: "#2DD4BF"
  status-offer: "#4ADE80"
  status-declined: "#F87171"
typography:
  display-mega:
    fontFamily: "Big Shoulders Display, sans-serif"
    fontSize: "clamp(44px, 9vw, 108px)"
    fontWeight: 800
    lineHeight: 0.88
    letterSpacing: "-0.01em"
  display-hero:
    fontFamily: "Big Shoulders Display, sans-serif"
    fontSize: "clamp(40px, 6.5vw, 72px)"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.005em"
  display-stat:
    fontFamily: "Big Shoulders Display, sans-serif"
    fontSize: "clamp(34px, 4vw, 52px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "normal"
  display-section:
    fontFamily: "Big Shoulders Display, sans-serif"
    fontSize: "clamp(30px, 4vw, 46px)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "normal"
  display:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "clamp(1.6rem, 3vw, 1.9rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "normal"
  label:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.08em"
  label-sm:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: "10px"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.06em"
  body-sm:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "14px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "14px"
  lg: "18px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.neon-green}"
    textColor: "#04120B"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "18px"
  stat-tile:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
---

# Design System: TraceOp

## Overview

**Creative North Star: "The Signal Room"**

TraceOp reads like a calm, dark control room where only the real signals glow. The near-black canvas recedes so the data (a fit score, a fresh role, an honest verdict) is the only thing that lights up, in a single confident neon green. It is analytical and precise without being cold: the tone is a trustworthy operator who tells you the truth, not a hype dashboard. Density is comfortable, not cramped; every surface is a quiet panel and the green is spent, not sprayed.

The world rejects the generic "AI SaaS" look on purpose: no gradient text, no decorative grid fields, no rainbow of accents, no glyphs pretending to be icons.

**Key Characteristics:**
- Near-black canvas, one neon-green accent, neutral cool-gray ink.
- Monospace for labels and data, humanist sans for reading, geometric sans for display.
- Flat panels at rest; depth is a whisper, never a glow-bomb.
- The accent marks real signals only.

## Colors

A monochrome-green system on black: one accent, a neutral ink ramp, and a reserved set of status hues that never double as decoration.

### Primary
- **Neon Green** (`#2FE08A`): the single accent. Primary actions, active nav, key figures, chart marks, focus. Used sparingly so it keeps meaning.
- **Neon Green Bright** (`#5CF0A8`): emphasis word in a heading, hover lift on the accent.

### Neutral
- **Void** (`#06090A`): app background.
- **Surface / Surface Alt** (`#0D1311` / `#131B18`): panels and insets.
- **Ink / Ink Soft / Ink Muted** (`#E6EDEA` / `#8FA39A` / `#55625B`): primary, secondary, and tertiary text; all cool-tinted, never flat gray.

### Status (reserved)
- Emailed cyan `#38BDF8`, Followed amber `#FBBF24`, Responded violet `#A78BFA`, Interview teal `#2DD4BF`, Offer green `#4ADE80`, Declined rose `#F87171`. Always paired with a text label, never color alone.

### Named Rules
**The One-Green Rule.** There is exactly one accent. A second "brand color" is a bug; status hues are not accents and always carry a label.
**The Solid-Emphasis Rule.** Emphasis comes from weight and color, never gradient text.

## Typography

**Display Font:** Space Grotesk (with sans-serif)
**Body Font:** Inter (with sans-serif)
**Label / Mono Font:** IBM Plex Mono

**Character:** Geometric display for headings, humanist Inter for prose, and IBM Plex Mono for the operator layer (labels, metrics, statuses) that gives the app its terminal-precise feel.

### Hierarchy
- **Display** (700, clamp 1.6–1.9rem, 1.05, -0.02em): page titles; the accent word is bright green, not gradient.
- **Body** (400, 14px, 1.6): reading text and drafts.
- **Label** (500, 11px, 0.08em, often uppercase): mono labels, KPI captions, chips, statuses.

### Named Rules
**The Operator-Mono Rule.** Monospace is for data, labels, and measurement, not decoration; running prose stays in Inter.

## Layout

Centered max-width content (roughly 1000–1160px) beside a fixed 216px sidebar. Responsive card grids use `auto-fit, minmax(...)` so KPI tiles and chart cards reflow from one column up. Rhythm follows the spacing scale (4/8/14/18/24px): tight within a group, generous between groups, more space above a heading than below it.

## Elevation & Depth

Flat by default. Panels sit on the void with a 1px hairline border (`--line`), not a shadow. Depth appears only as a response to state: a subtle green ring on hover (`--glow-accent`) and a small lift. No zero-offset colored halos as decoration.

### Named Rules
**The Flat-By-Default Rule.** Surfaces are flat at rest; a shadow or ring is a reaction to hover/focus/elevation, never ambient decoration.

## Shapes

Rounded, calm geometry: 8px on controls and chips, 12–14px on cards and panels, full pill for tags and status badges. Borders are 1px hairlines in the green-tinted `--line`; a colored side-border thicker than 1px is banned.

## Components

### Buttons
- **Shape:** 8px radius.
- **Primary:** neon-green background, near-black ink (`#04120B`), 8px/16px padding.
- **Ghost:** transparent, hairline border, ink-soft text.
- **States:** four-state `.ui-btn` — hover brightens, active nudges down 1px, disabled drops to 45% and blocks the cursor. Focus uses the global green ring.

### Cards / Containers
- **Corner:** 14px. **Background:** surface. **Border:** 1px `--line`. **Padding:** 18px. **Hover:** `.card-lift` (green ring + 2px rise), state-only.

### Inputs / Fields
- Surface-alt background, 1px `--line` border, 7–9px padding, Inter text; green focus ring.

### Navigation
- Fixed left sidebar; items are drawn SVG icons (1.75px stroke, `currentColor`) plus a mono label. Active item: bright-green text, accent-soft background, hairline border. Icons are never unicode glyphs or emoji.

### Charts (signature)
- Recharts themed from tokens: single-hue green for magnitude, a validated 3-step green ordinal ramp for ordered categories, reserved status hues for status donuts (with legend). One axis, hairline grid, hover tooltip.

## Do's and Don'ts

### Do:
- **Do** spend the neon green only on real signals (actions, active state, key figures, chart marks).
- **Do** tint secondary text from the ink ramp (cool gray), never flat `#888`.
- **Do** draw icons as SVG in one consistent stroke and weight.
- **Do** keep panels flat, letting hover/focus introduce the only depth.

### Don't:
- **Don't** use gradient text anywhere (headings or metrics).
- **Don't** add decorative dot/line-grid backgrounds; grids are for canvas/map/measurement only.
- **Don't** put a colored side-border thicker than 1px on cards, list items, or callouts.
- **Don't** substitute unicode glyphs or emoji for an icon system.
- **Don't** introduce a second accent color; status hues are labeled, not decorative.
