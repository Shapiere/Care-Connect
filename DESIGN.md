---
name: "CareConnect"
description: "Atlas Aksi Nusantara: maritime-topographic civic relief design system for verified Indonesian donations and volunteering."
colors:
  sea: "#0d2933"
  sea-elevated: "#143a47"
  sea-line: "#214d5c"
  sea-border: "#5a8a99"
  sea-muted: "#b6cdd4"
  sea-soft: "#8cb0bc"
  verified: "#0d7a5f"
  verified-hover: "#0a624c"
  verified-ink: "#085e48"
  verified-soft: "#e6f5f0"
  verified-light: "#5eead4"
  beacon: "#b45309"
  beacon-hover: "#9a4206"
  beacon-bright: "#f59e0b"
  beacon-bright-hover: "#e59008"
  beacon-soft: "#fef3c7"
  beacon-ink: "#92400e"
  danger: "#b91c1c"
  danger-hover: "#991b1b"
  danger-soft: "#fef2f2"
  canvas: "#f4f7f6"
  surface: "#ffffff"
  surface-subtle: "#e9efef"
  ink: "#0f1f24"
  ink-secondary: "#41565e"
  ink-muted: "#536870"
  border: "#d5e0df"
  border-strong: "#7a9196"
typography:
  display:
    fontFamily: "Bricolage Grotesque, system-ui, -apple-system, sans-serif"
    fontSize: "3.35rem"
    fontWeight: 800
    lineHeight: 1.06
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Bricolage Grotesque, system-ui, -apple-system, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bricolage Grotesque, system-ui, -apple-system, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.02em"
  card-title:
    fontFamily: "Bricolage Grotesque, system-ui, -apple-system, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Hanken Grotesk, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  body-sm:
    fontFamily: "Hanken Grotesk, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "Hanken Grotesk, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0em"
  caption:
    fontFamily: "Hanken Grotesk, system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
  data:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
    fontFeature: '"tnum" 1'
rounded:
  xs: "8px"
  sm: "9px"
  control: "10px"
  md: "12px"
  lg: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  2xl: "32px"
  3xl: "48px"
  4xl: "64px"
  container-max: "1200px"
  touch-min: "44px"
  navbar-height: "64px"
components:
  button-primary:
    backgroundColor: "{colors.sea}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
    height: "{spacing.touch-min}"
  button-primary-hover:
    backgroundColor: "{colors.sea-elevated}"
  button-beacon:
    backgroundColor: "{colors.beacon}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
    height: "{spacing.touch-min}"
  button-beacon-hover:
    backgroundColor: "{colors.beacon-hover}"
  button-beacon-bright:
    backgroundColor: "{colors.beacon-bright}"
    textColor: "{colors.sea}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
    height: "{spacing.touch-min}"
  button-beacon-bright-hover:
    backgroundColor: "{colors.beacon-bright-hover}"
  button-verified:
    backgroundColor: "{colors.verified}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
    height: "{spacing.touch-min}"
  button-verified-hover:
    backgroundColor: "{colors.verified-hover}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
    height: "{spacing.touch-min}"
  button-outline-hover:
    backgroundColor: "{colors.surface-subtle}"
  button-outline-light:
    backgroundColor: "transparent"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
    height: "{spacing.touch-min}"
  button-outline-light-hover:
    backgroundColor: "{colors.sea-elevated}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
    height: "{spacing.touch-min}"
  button-danger-hover:
    backgroundColor: "{colors.danger-hover}"
  button-danger-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
    height: "{spacing.touch-min}"
  button-danger-outline-hover:
    backgroundColor: "{colors.danger-soft}"
  badge-verified:
    backgroundColor: "{colors.verified-soft}"
    textColor: "{colors.verified-ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  badge-pending:
    backgroundColor: "{colors.beacon-soft}"
    textColor: "{colors.beacon-ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  badge-rejected:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  badge-urgent:
    backgroundColor: "{colors.beacon}"
    textColor: "{colors.surface}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  badge-sea:
    backgroundColor: "{colors.sea}"
    textColor: "{colors.surface}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  badge-neutral:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  input-default:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.control}"
    padding: "10px 14px"
    height: "{spacing.touch-min}"
  card-project:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  navbar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    height: "{spacing.navbar-height}"
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xl}"
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "{spacing.xl}"
    width: "576px"
  atlas-pin-active:
    backgroundColor: "{colors.beacon-bright}"
    textColor: "{colors.sea}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
---

# Design System: CareConnect

## Overview

**Creative North Star: "Atlas Aksi Nusantara"**

CareConnect adopts the visual language of an Indonesian maritime-topographic civic relief atlas: calm, daylight-legible Coastal Survey White sheets anchored by a committed Deep Archipelago Sea hero band, crisp hairline survey divisions, unobstructed warm documentary photography, and restrained emerald and amber signals that denote verified truth and focused donation action. Rather than dressing a charity platform in sentimental pastels or generic SaaS cards, the system treats accountability as cartography — grounding every campaign on a Natural Earth 1:10m projected coastline of Indonesia while exposing the exact verification trail behind every Rupiah.

The architecture enforces a strict route-aware Two-Mode Split across shell, header, density, and footer. Public Persuade surfaces (Home, Kegiatan directory, Campaign Detail, About, and cartographic 404) pair editorial typography, hairline-divided category indices, unobstructed 16:10 photography, and a light architectural closing band above a dark editorial colophon footer — reserving full-bleed Deep Archipelago Sea strictly for the Home Atlas hero (where the sticky navbar opens seamlessly dark and transitions to white on scroll) and the right-hand cartographic panel of the full-height split-screen Auth routes. Internal Operate workspaces (Admin Panel, Riwayat Donasi, Galang Dana Saya, Relawan) switch to crisp light Pure Sheet White workbench headers, fused search and status toolbars, hairline KPI strips, slim one-line utility footers, and slide-over Audit Verification Drawers without marketing brochure chrome.

To preserve studio craft and prevent template drift, CareConnect deliberately rejects warm cream palettes, terracotta accents, rubber-stamped dark header slabs on internal pages, ALL-CAPS eyebrow labels, decorative 01/02/03/04 step circles, pastel icon-in-rounded-square tiles, single italic or recolored headline words, left-edge colored accent stripes, hard offset shadows, concentric radar SVG filler, competing solid red-and-green drawer footers, and double-dark closing banners above the dark footer.

**Key Characteristics:**

- Route-aware three-context shell: Persuade routes wear an editorial dark colophon footer (with a seamless dark-to-light navbar on Home); Operate routes use light workbench headers and a slim one-line utility footer; Auth routes render full-viewport 50/50 split screens with no global navbar or footer.
- Real cartographic geography: static Natural Earth 1:10m Indonesia province coastlines and neighboring landmasses projected in Mercator onto a 1000×390 viewBox, reused on the Home Atlas hero, Campaign Detail field dossier, Auth backdrop, and cartographic 404.
- Calm, unified CTA hierarchy: Lighthouse Signal Amber (#f59e0b with #0d2933 ink) anchors focused donation CTAs across Hero, Spotlight, Campaign Detail, and DonationModal; default grid cards use a quiet hairline footer (`Donasi` outline + `Detail` link); Admin drawers pair solid Topographic Emerald approvals with crisp destructive outline `Tolak` buttons.
- Zero pastel icon-tile clutter: unboxed 16px Lucide icons, hairline-divided metric strips and tables, unobstructed 16:10 documentary photography, and 2-column desktop dialogs that fit within a single viewport without scroll clipping.
- Expressive yet grounded typography pairing Bricolage Grotesque display headings with Hanken Grotesk UI prose, reserving JetBrains Mono strictly for coordinates, campaign reference codes (such as CC-SB-0004), and simulated bank account numbers.

## Colors

A daylight-legible maritime-topographic palette pairing crisp coastal neutrals with a focused Deep Archipelago Sea hero surface, Topographic Emerald verification signals, and WCAG-verified Maritime Beacon Amber action cues. All tokens live in `frontend/src/index.css` inside the Tailwind CSS v4 `@theme` block (where warning aliases `warning`, `warning-soft`, and `warning-ink` map directly to the corresponding `beacon`, `beacon-soft`, and `beacon-ink` hex values).

### Primary

- **Deep Archipelago Sea** (#0d2933): Committed dark structural surface reserved for the Home Atlas hero band (and seamless unscrolled Home navbar), the Campaign Detail location inset, the split-screen Auth cartographic panel, the Persuade editorial colophon footer, simulated transfer account slips, primary light-surface buttons, and dark status badges.
- **Deep Sea Elevated** (#143a47): Hover fill for primary buttons and dark-band outline controls, as well as subtle inset badges on Deep Archipelago Sea surfaces.
- **Deep Sea Line** (#214d5c): Decorative structural dividers and horizontal rules inside dark bands (never used as an interactive control boundary).
- **Chart Sea Border** (#5a8a99): WCAG 1.4.11 interactive border token for outline buttons, copy-account triggers, avatar triggers, and dark-band controls (4.00:1 contrast on #0d2933, 3.20:1 on #143a47).
- **Sea Mist Ink** (#b6cdd4): Secondary body copy, editorial footer links, and captions resting on Deep Archipelago Sea (9.17:1 contrast).
- **Horizon Slate Ink** (#8cb0bc): Quiet metadata, coordinate stamps, and secondary notes on Deep Archipelago Sea (6.55:1 contrast).

### Secondary

- **Topographic Emerald** (#0d7a5f): Verification and trust accent used for verified progress bar fills, affirmative admin approval buttons (5.29:1 with white text), active navigation underlines, form carets, and default light-surface keyboard focus outlines.
- **Topographic Emerald Hover** (#0a624c): Hover and active state for verified buttons (7.33:1 with white text).
- **Verified Emerald Ink** (#085e48): High-contrast emerald text for verified status badges, active links, and verification notes on soft mint tints (6.91:1 on #e6f5f0).
- **Verified Mint Tint** (#e6f5f0): Soft tinted fill for verified badges, upload-ready proof previews, and active mobile nav items.
- **Reef Signal Teal** (#5eead4): High-luminance trust accent, active Home dark-navbar underline, and inactive archipelago pin dots on Deep Archipelago Sea (10.27:1 on #0d2933).

### Tertiary

- **Maritime Beacon Amber** (#b45309): Urgent deadline badge fill and light-surface notification counter fill with white text (5.02:1 WCAG AA contrast).
- **Maritime Beacon Hover** (#9a4206): Hover state for burnt amber controls (6.65:1 with white text).
- **Lighthouse Signal Amber** (#f59e0b): Unified high-priority donation action fill (Hero Dossier, Spotlight Card, Campaign Detail, and DonationModal submit), active archipelago pin pill, and active connector beam — paired strictly with Deep Archipelago Sea ink (#0d2933, 7.07:1 AAA contrast) and used as the keyboard focus outline on dark bands.
- **Lighthouse Signal Hover** (#e59008): Hover state for bright beacon buttons (6.08:1 with #0d2933 ink).
- **Beacon Wash Tint** (#fef3c7): Soft warning and pending-review background fill.
- **Beacon Umber Ink** (#92400e): Text color inside pending badges and warning banners (6.37:1 on #fef3c7).

### Semantic

- **Alert Crimson** (#b91c1c): Destructive modal confirmation buttons (6.47:1 with white text), destructive outline reject buttons inside Admin review drawers, rejected status text, and inline validation errors.
- **Alert Crimson Hover** (#991b1b): Hover state for solid destructive buttons.
- **Alert Rose Tint** (#fef2f2): Soft background fill for rejected badges, destructive outline button hover states, rejection-reason callouts, and error alerts (5.91:1 with #b91c1c text).

### Neutral

- **Coastal Survey White** (#f4f7f6): Default application canvas providing calm daylight separation beneath Pure Sheet White surfaces and hosting the slim Operate utility footer.
- **Pure Sheet White** (#ffffff): Primary elevated sheet for the sticky navbar, light workbench headers, campaign cards, tables, modals, slide-over drawers, dropdown menus, the Home Field Dossier Card, and the light architectural closing band.
- **Muted Tidal** (#e9efef): Subtle neutral fill for progress bar tracks, skeleton loading blocks, pill-tab tracks, proof inspection canvases, hover states on ghost buttons, and neutral badges.
- **Deep Charcoal Ink** (#0f1f24): Primary body and heading ink on light surfaces (15.69:1 on #f4f7f6).
- **Harbor Slate Ink** (#41565e): Secondary body prose, inactive navigation links, and modal descriptions (7.17:1 on #f4f7f6).
- **Sounding Gray Ink** (#536870): Muted metadata, timestamps, inline category labels, helper copy, and input placeholders (5.90:1 on #ffffff, 5.48:1 on #f4f7f6, 5.01:1 on #e9efef).
- **Survey Hairline** (#d5e0df): Structural 1px borders separating cards from the canvas, table rows, hairline KPI strips, headers, and dialog columns.
- **Control Boundary Slate** (#7a9196): Interactive 1px border token for text inputs, custom dropdown triggers, inactive filter pills, and outline buttons on light surfaces (3.32:1 on #ffffff, 3.08:1 on #f4f7f6).

### Category Palette

Eight domain-specific campaign categories defined in `frontend/src/lib/categories.js` provide WCAG AA fallback fills for `CategoryImageFallback` and semantic detail pills while default grid cards render categories as calm inline typography: Pendidikan (#164e78 on #e8f1f8), Kesehatan (#9f1239 on #fceef0), Lingkungan (#085e48 on #e6f5f0), Bencana Alam (#b91c1c on #fef2f2), Sosial & Kemanusiaan (#92400e on #fef3c7), Panti Asuhan (#2d4a6b on #eef2f7), Infrastruktur (#0f5466 on #e6f4f7), and Lainnya (#344950 on #e9efef).

### Named Rules

**The Verified Beacon Rule.** Never place white text on bright amber (#f59e0b), which fails WCAG AA contrast. Use Lighthouse Signal Amber (#f59e0b) with Deep Archipelago Sea ink (#0d2933, 7.07:1 AAA) as the unified primary donation CTA across Hero, Spotlight, Campaign Detail, and DonationModal (switching its focus ring to #0d2933 on white surfaces), and use Maritime Beacon Amber (#b45309, 5.02:1 AA) with white text for urgent countdown badges and light-surface notification counters.

**The Contrast-First Boundary Rule.** Every interactive control boundary must meet WCAG 1.4.11 non-text contrast (at least 3:1). Use Control Boundary Slate (#7a9196, 3.32:1 on white) for inputs, custom Radix dropdown triggers, and outline buttons on light surfaces, and Chart Sea Border (#5a8a99, 4.00:1 on Deep Archipelago Sea) for interactive controls resting on dark sea bands; reserve Survey Hairline (#d5e0df) and Deep Sea Line (#214d5c) strictly for structural dividers.

## Typography

**Display Font:** Bricolage Grotesque (weights 500, 600, 700, 800, optical sizing 12–96, falling back to system sans-serif) brings crisp, geometric warmth and unmistakable character to civic headlines without feeling decorative or fragile.

**Body Font:** Hanken Grotesk (weights 400, 500, 600, 700, falling back to system sans-serif) carries all interface prose, buttons, forms, and operational tables with open counters and clean Indonesian clarity at dense sizes.

**Data-Mono Font:** JetBrains Mono (weights 500, 600, falling back to system monospace) is loaded solely for geographic coordinates, campaign reference codes, and simulated bank account numbers.

Headings apply balanced line wrapping and a top scroll margin of 88px (5.5rem) so anchor jumps clear the sticky 64px navigation bar. Body paragraphs apply pretty wrapping to prevent awkward orphans. All Indonesian Rupiah amounts, percentages, countdowns, and pagination counters enable tabular numerals.

### Hierarchy

- **Display Hero** (weight 800, 53.6px / 3.35rem at desktop, 1.06 line-height, -0.03em tracking): Anchors the Home Deep Archipelago Sea hero headline, stepping down cleanly on smaller viewports (36px mobile, 48px small tablet).
- **Page Headline** (weight 800, 36px / 2.25rem, 1.15 line-height, -0.03em tracking): Leads editorial directory, About manifesto, and campaign detail mastheads; internal Operate workspace headers use a tighter 24px–28px scale.
- **Section & Dialog Title** (weight 700, 20px / 1.25rem, 1.35 line-height, -0.02em tracking): Heads major page sections, modal headers, and spotlight campaign cards (24px / 1.5rem on desktop spotlight).
- **Card & Drawer Title** (weight 700, 18px / 1.125rem, 1.35 line-height, -0.02em tracking): Titles default campaign cards, slide-over review drawers, and empty states.
- **Body Prose** (weight 400, 16px / 1rem, 1.6 line-height): Default reading voice for campaign stories and lead copy, capped at a comfortable 65ch–68ch reading measure.
- **Body Small** (weight 400, 14px / 0.875rem, 1.6 line-height): Compact prose for card excerpts, dialog descriptions, form inputs, and operational ledger rows.
- **UI Control Label** (weight 600, 14px / 0.875rem, 1.4 line-height): Sentence- or title-case labels for buttons, navigation links, form labels, tabs, and dropdown menu items (never tracked-out ALL-CAPS).
- **Caption & Badge** (weight 500–600, 12px / 0.75rem, 1.4 line-height): Smallest permitted text size across status badges, inline card metadata, timestamps, field hints, and map pin labels.
- **Numeric & Reference Data** (weight 500–600, 14px / 0.875rem default, 16px on simulated account slip, tabular numerals): Exclusively for coordinates, campaign reference codes, and bank account numbers.

### Named Rules

**The No-Costume Monospace Rule.** Reserve JetBrains Mono strictly for geographic coordinates, campaign reference codes (CC-SB-0004), and simulated bank account numbers (8801-2026-0419). Never apply monospace as a technical costume to eyebrows, headings, navigation chrome, or mixed-prose UI labels; use Hanken Grotesk or Bricolage Grotesque with tabular numerals for Rupiah figures, percentages, and counts inside prose.

**The 12px Legibility Floor Rule.** No visible text anywhere in the interface — including map pin labels, notification unread counters, badge pills, timestamps, or helper notes — may render smaller than 12px (0.75rem).

## Layout

CareConnect uses a route-aware document shell (`min-height: 100dvh`) owning a single `<main id="main-content">` landmark paired with a skip-to-content link. Page components never emit their own `<main>` tag:

- **Persuade routes (`/`, `/projects`, `/projects/:id`, `/about`, `*`):** Sticky 64px `Navbar` (seamless dark sea at top of `/`, crisp white when scrolled or on other routes) + `<main>` + dark Deep Archipelago Sea editorial colophon `Footer`.
- **Operate routes (`/admin`, `/riwayat-donasi`, `/galang-dana-saya`, `/relawan`):** Sticky light `Navbar` + compact light Pure Sheet White workbench header with fused tabs + `<main>` + slim one-line Coastal Survey White utility `Footer`.
- **Auth routes (`/login`, `/register`):** Full-height 50/50 split screen inside `<main>` with no global navbar or marketing footer (single brand bar inside the left form column, eliminating multi-logo repetition).

### Container & Breakpoints

Because Tailwind CSS v4 generates its built-in `.container` inside `@layer utilities`, CareConnect defines its centered container with `@utility container` in `frontend/src/index.css` so it wins the cascade at every breakpoint:

- **Mobile (below 640px, verified down to 360px):** Fluid width `min(100% - 2rem, 1200px)`, guaranteeing exact 16px horizontal gutters on both edges.
- **Small tablet and up (640px and above):** Fluid width `min(100% - 3rem, 1200px)`, guaranteeing exact 24px horizontal gutters from 640px through 1248px and centering at a 1200px maximum width on desktop (120px gutters at 1440px).
- **Standard responsive breakpoints:** Small (640px), Medium (768px — mobile drawer to desktop 4-link navbar, table vs mobile card swap, 2-column modal split), Large (1024px — 12-column asymmetric grids and split Auth), Extra Large (1280px — full hero spacing).

### Two-Mode Grid & Spacing Rhythm

- **Persuade surfaces:** Use a 12-column grid with generous 32px–40px gaps. The Home hero pairs a single-row search bar and Natural Earth 1:10m 1000×390 Indonesia map (7–8 columns) with the pure-white Field Dossier Card (4–5 columns) and integrates live verification metrics into the bottom of the dark sea band. Below the fold: a 4×2 hairline-divided typographic category index with live counts, one wide 12-column spotlight card above a balanced 3-column grid (5 distinct campaigns visible on Home), and a light Pure Sheet White architectural closing band with 3 hairline-divided pathways contrasting sharply before the dark footer.
- **Operate surfaces:** Use compact 20px–24px light workbench headers, hairline-divided KPI strips (replacing separate floating metric cards), fused table toolbars combining segmented status filters with inline search, hidden single-page pagination, and right-edge scroll fades on mobile tab bars. All 12-column grid children wrapping scrolling tabs or truncated copy declare minimum width zero (`min-w-0`) for zero horizontal overflow down to 360px.

## Elevation & Depth

Surfaces sit primarily on a flat, crisp cartographic plane separated by tone (Coastal Survey White canvas under Pure Sheet White cards) and 1px hairline borders. Soft, offset Deep Archipelago Sea-tinted shadows are reserved strictly for floating transient layers that detach above the page.

### Shadow Vocabulary

- **Card Shadow** (`0 2px 8px -2px rgba(13, 41, 51, 0.06), 0 1px 2px rgba(13, 41, 51, 0.04)`): Subtle lift reserved exclusively for active pill-tab triggers sitting inside a Muted Tidal track.
- **Elevated Shadow** (`0 14px 34px -12px rgba(13, 41, 51, 0.14), 0 4px 12px -4px rgba(13, 41, 51, 0.06)`): Floating elevation for account dropdown menus, custom Radix sort/category dropdowns, and the notification popover panel (no competing outer border or ring).
- **Modal Shadow** (`0 24px 64px -16px rgba(13, 41, 51, 0.24), 0 8px 20px -8px rgba(13, 41, 51, 0.1)`): Deep floating elevation for centered dialogs and full-height slide-over review sheets above a translucent Deep Archipelago Sea backdrop (60% opacity with subtle 2px backdrop blur).

### Motion Signature

All interactive transitions list explicit CSS properties (never `transition: all`) and follow a single exponential ease-out curve (`cubic-bezier(0.16, 1, 0.3, 1)`, zero bounce) with snappy durations: 120ms for menu and inbox rows, 150ms for buttons and tabs, 180ms–220ms for navbar scroll state and dialogs, 240ms–260ms for the shared navbar active indicator and slide-over sheets, and 450ms for the active archipelago connector beam. The root application wraps Motion in `MotionConfig reducedMotion="user"` alongside a global CSS `prefers-reduced-motion` media query. Full motion and shadow tokens live in `.impeccable/design.json`.

### Named Rules

**The Single-Elevation Rule.** Declare elevation once per surface: use either a 1px hairline border (for cards, tables, and inline panels on Coastal Survey White) or a soft offset shadow (for floating dropdown menus, notification popovers, dialogs, and slide-over drawers). Never combine a dark 1px border or ring with a wide soft shadow on the same element.

**The No Nested Cards Rule.** Never place a bordered rounded card inside another bordered rounded card. Inside modals, drawers, summary strips, and form panels, separate subsections with flush hairline dividers (border-t / divide-y / divide-x) or flat soft tonal fills such as Coastal Survey White (#f4f7f6) or Muted Tidal (#e9efef).

## Shapes

CareConnect uses restrained, pragmatic curvature calibrated by element hierarchy — crisp enough for an operational ledger, approachable enough for civic giving — without mixing flat broadsheet corners and exaggerated bubbles:

- **Small elements (8px–9px radius):** Dropdown menu items, compact inline buttons, and pill-tab triggers.
- **Standard controls (10px radius):** All medium buttons, icon buttons, text inputs, custom dropdown triggers, textareas, and the skip-to-content link.
- **Floating & inset containers (12px radius):** Dropdown menus, hairline metric strips, unified table containers, and simulated bank account slips.
- **Primary surfaces (16px radius):** Campaign cards, centered dialogs, and the notification popover panel.
- **Full capsules (9999px radius):** Status badges, circular user avatars, active map beacon pins, progress bar tracks and fills, and custom scrollbar thumbs.
- **Photographic framing:** Documentary campaign covers render full-bleed and unobstructed inside a 16:10 aspect ratio with explicit intrinsic dimensions (900×562) and zero desaturation filters.

## Components

All interactive primitives live in `frontend/src/components/ui/` using unstyled Radix UI accessibility primitives and `class-variance-authority`, paired with domain-specific shared components in `frontend/src/components/`. Icons come exclusively from Lucide React, rendered bare inline without pastel rounded-square wrappers.

### Buttons

Grounded, tactile action controls with explicit property transitions, 44px minimum touch height on standard sizes, and surface-aware focus rings.

- **Shape & spacing:** Softly rounded corners (10px radius on medium, 9px on small, 11px on large). Medium size uses 44px minimum height with 20px horizontal padding; icon-only buttons are 44×44px squares; compact small buttons (36px desktop) expand to 44px on mobile touch viewports.
- **Variants:** `primary` (Deep Archipelago Sea, white text), `beaconBright` (Lighthouse Signal Amber, Deep Archipelago Sea ink — unified primary donation CTA on Hero, Spotlight, Detail, and DonationModal), `beacon` (Maritime Beacon Amber, white text), `verified` (Topographic Emerald, white text — affirmative admin approval actions), `outline` (Pure Sheet White with Control Boundary Slate 1px border — calm grid-card `Donasi` trigger and secondary actions), `outlineLight` (transparent with Chart Sea Border 1px border on dark sea bands), `ghost` (transparent with Harbor Slate Ink), `danger` (Alert Crimson, white text — permanent delete confirmation), and destructive outline (`border-danger/45 bg-surface text-danger hover:bg-danger-soft` — calm `Tolak` actions beside solid emerald approvals inside Admin drawers).
- **States:** Hover deepens fill or shifts to soft tint; active translates down 1px on solid variants; disabled lowers opacity to 50% and disables pointer events; keyboard focus renders a 2px offset outline matched to the surface.

### Badges & Inline Metadata

Compact, sentence-case Indonesian status signifiers (`Menunggu`, `Terverifikasi`, `Ditolak`, `Tayang`, `Diterima`) keeping operational queues immediately scannable without uppercase chrome or noisy pastel category boxes on grid cards.

- **Shape & spacing:** Full pill capsule (9999px radius), 2px vertical and 10px horizontal padding, 12px semibold Hanken Grotesk with 20px line-height.
- **Variants:** `verified` (Verified Mint Tint with Verified Emerald Ink), `pending` (Beacon Wash Tint with Beacon Umber Ink), `rejected` (Alert Rose Tint with Alert Crimson), `urgent` (solid Maritime Beacon Amber with white text), `sea` (Deep Archipelago Sea with white text), and `neutral` (Muted Tidal with Harbor Slate Ink).

### Inputs & Radix Dropdown Selectors

Clear daylight controls replacing unstyled native select boxes on sort, category, and campaign pickers.

- **Shape & spacing:** 10px radius, 44px minimum height, 10px vertical and 14px horizontal padding, Pure Sheet White background, 1px Control Boundary Slate border (#7a9196). Custom Radix `DropdownMenu` triggers match the exact height and border of text inputs and display a right chevron plus emerald checkmarks on the active option.
- **States:** Hover deepens border subtly; focus shifts border to Topographic Emerald with a single 2px emerald keyboard outline (no double box-shadow rings); error shifts border to Alert Crimson with an inline message directly beneath the control, scrolling the first invalid field into view and focusing it on submit; disabled switches to Muted Tidal fill with muted ink.

### Tabs

Accessible Radix Tabs paired with mounted `TabsContent` panels so ARIA `aria-controls` references never dangle.

- **Underline variant:** Borderless bottom-bordered tab strip fused into light workbench headers (Admin Panel, Volunteer workspace) and directory filter bars (Kegiatan) with a 2px Deep Archipelago Sea bottom rule, 44px touch height, automatic center-scroll on deep-linked mobile tabs, and a subtle right-edge horizontal scroll fade gradient on narrow screens.
- **Pill variant:** Segmented Muted Tidal track (12px radius, 4px padding) with 9px-radius triggers lifting onto Pure Sheet White with the subtle card shadow, fused inside ledger toolbars on Riwayat Donasi and Galang Dana Saya.

### Project Card

Photographic-first campaign unit supporting both `default` vertical grid layout and `spotlight` 12-column horizontal layout.

- **Anatomy:** Full-bleed unobstructed 16:10 documentary photo (or `CategoryImageFallback`) with zero floating region overlays (showing only a minimal top-right status badge when completed, expired, or urgent within 30 days); inline editorial metadata row above the title pairing semibold region name, a 1px vertical hairline divider, and muted category text (no pastel chip box or middot); 2-line Bricolage Grotesque title; excerpt; tabular Rupiah collected and target row; GPU-animated (`scaleX`) Topographic Emerald verified progress bar; and single non-duplicated deadline or remaining-amount slot.
- **Footer actions:** `spotlight` leads with unified `beaconBright` `Donasi Sekarang` (`focus-visible:outline-sea`) plus `Lihat Detail` outline; `default` grid cards close with a calm hairline footer row housing a compact `Donasi` outline button (shifting to Deep Archipelago Sea on hover, or quiet status text when closed) on the left and a quiet `Detail` chevron link on the right.

### Dialog & Audit Verification Sheet

Focused overlays built on Radix Dialog with scroll-chaining containment (`overscroll-behavior: contain`), Escape dismissal, focus trapping, clean Pure Sheet White footers, and 44×44px close buttons.

- **2-column desktop dialogs:** `DonationModal` (820px max width: left simulated Bank Nusa Digital `8801-2026-0419` slip and nominal grid; right compact proof dropzone without icon tile, hairline-divided guest fields, and message; unified `beaconBright` submit) and `CreateCharityModal` (860px max width: left `Judul kegiatan`, Radix `DropdownMenu` category picker, target/deadline, and story; right live 16:10 cover photo preview/dropzone and quiet review note) fit cleanly within a desktop viewport without scroll-edge clipping.
- **Focused inspection & confirmation dialogs:** `ProofViewer` renders an edge-to-edge Muted Tidal inspection canvas with optional status badge, keyboard-accessible zoom toggle, and open-in-new-tab link; `ConfirmModal` uses an `alertdialog` role with a crisp inline 18px alert icon beside the title (no pastel square tile) and bolds quoted campaign names inside the confirmation message.
- **Sheet (Operate signature move):** Full-height right-side slide-over drawer (up to 576px wide, 260ms exponential slide) powering the Admin Panel’s Audit Verification Drawers and mobile navigation, using flush hairline sections, human-readable proof labels (`Lampiran bukti transfer` + format badge instead of raw UUIDs), conditional `Pratinjau Halaman` links for unapproved drafts, and solid emerald approval paired with calm destructive outline `Tolak` actions.

### Navigation, Inbox & Two-Mode Footer

Focused chrome calibrated to each surface mode.

- **Navbar:** Sticky 64px bar with CareConnect mark and four Indonesian links (`Beranda`, `Kegiatan`, `Relawan`, `Tentang`) sharing a Motion `layoutId` underline indicator. On `/` while unscrolled (`scrollY < 24`), the bar renders seamlessly in Deep Archipelago Sea with Reef Signal Teal underline and bright amber `Daftar` button, transitioning smoothly to translucent Pure Sheet White on scroll (and staying white on all non-Home routes). Signed-in admins receive a direct desktop `Admin` shortcut beside the notification bell and Avatar Account Dropdown; mobile keeps the 44×44px Notification Bell visible beside the 44×44px drawer trigger.
- **NotificationDropdown:** Linear-grade hairline-divided inbox (`divide-y divide-border`) with a 6px left-margin emerald unread dot (with screen-reader-only text) and bare 16px semantic Lucide icons — zero pastel rounded-square tiles or row washes.
- **Footer:** `variant="editorial"` renders a clean 2-column Deep Archipelago Sea colophon with honest portfolio framing and quiet mono coordinates (`6°LU–11°LS  95°BT–141°BT`), removing fake contact details and pill boxes; `variant="utility"` renders a slim one-line Coastal Survey White bar on Operate workspaces.

### Empty State

Calm, action-oriented recovery surface constrained comfortably on canvas rather than stretched across full-width white cards. Renders an unboxed 28px Lucide icon, Bricolage Grotesque title, plain Indonesian recovery guidance, and clear action trigger.

### Nusantara Atlas Map (Persuade Signature Component)

An interactive cartographic SVG map (`frontend/src/components/NusantaraAtlasMap.jsx` + `frontend/src/lib/indonesiaGeo.js`) built from Natural Earth 1:10m Indonesian province boundaries and clipped neighboring landmasses, Mercator-projected onto a 1000×390 viewBox with true archipelago proportions.

- **Desktop & tablet (768px and above):** Two-pass coastline rendering (bright coastal shoreline stroke over whisper-thin internal province hairlines), quiet dashed Equator line and ultra-faint graticule, and understated bottom-left legend (`Lokasi aktif` amber dot + `Titik wilayah lain, klik untuk meninjau` emerald dot). Inactive regions display clean glowing Reef Signal Teal survey dots with hover rings and 44×44px keyboard-navigable (`Arrow`, `Home`, `End`) button targets; only the active region renders a crisp Lighthouse Signal Amber pill connected via an animated 450ms amber beam cleanly to the white Field Dossier Card.
- **Mobile (below 768px):** Renders a streamlined horizontal region chip strip directly above the active campaign card (no redundant mini-silhouette card) so campaign title and Rupiah progress sit above the fold at 390×844.

## Do's and Don'ts

### Do:

- **Do** preserve the route-aware shell split: full-bleed Deep Archipelago Sea belongs only on the Home hero band, the Auth split backdrop, and the Persuade editorial footer; keep all Operate workspaces and the Kegiatan directory on light Pure Sheet White headers with hairline-fused toolbars.
- **Do** enforce tabular numerals on every Rupiah amount, percentage, countdown, and queue badge so figures stay vertically aligned as data updates.
- **Do** pair focus outlines to their surrounding surface: Topographic Emerald (#0d7a5f) on light backgrounds, Deep Archipelago Sea (#0d2933) on verified buttons and Lighthouse Signal Amber buttons sitting on white cards, and Lighthouse Signal Amber (#f59e0b) on dark sea bands.
- **Do** keep documentary photography unobstructed on cards and detail headers, placing region and category metadata on a clean inline hairline row above the title or beneath the image frame.
- **Do** keep primary interactive hit targets at least 44px on touch viewports — including icon-only navbar controls, dialog and sheet close buttons, mobile card actions, pagination buttons, and file replace or delete actions.
- **Do** animate only compositor-friendly properties (transform and opacity) using the Atlas exponential ease-out curve (cubic-bezier(0.16, 1, 0.3, 1)) wrapped in user reduced-motion preferences.
- **Do** reset or synchronize local form state whenever a mounted modal or drawer reopens or switches its target record, and release every created object URL on cleanup.

### Don't:

- **Don't** introduce warm cream (#f4f1ea), terracotta (#d97757), or unapproved legacy display fonts (DM Serif Display, Plus Jakarta Sans, Inter, Playfair Display, Space Grotesk).
- **Don't** stamp dark #0d2933 marketing header slabs onto Operate workspaces or place a dark rounded CTA banner directly above the dark editorial footer.
- **Don't** add ALL-CAPS eyebrow labels, decorative 01/02/03/04 step badges, pastel icon-in-rounded-square tiles, concentric radar SVG filler, or single italic or recolored headline accent words.
- **Don't** place solid red and solid green buttons side by side in review drawers; keep the affirmative approval solid emerald and style rejection as a crisp destructive outline button.
- **Don't** leak raw UUID hashes in UI labels, invent fake clickable contact details above a demo disclaimer, join metadata with decorative middle dots, or use generic transition-all utilities.
- **Don't** use raw unstyled select menus for campaign filters/selectors or auto-committing dropdowns for financial status changes; use Radix DropdownMenu controls and explicit drawer review actions.
- **Don't** place a duplicate main landmark inside page components — App.jsx owns the single main landmark (id main-content) paired with the skip link.
