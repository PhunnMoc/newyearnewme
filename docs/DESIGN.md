---
name: "Chronicle Slate"
description: "A minimalist, modern-classic dark-first design system for yearly planning, habit discipline, and Material You Android widgets."
---

## Overview

Chronicle Neutral adopts a Notion-inspired minimalist aesthetic: neutral monochrome surfaces (`#131313` / `#1F1F1F` in dark mode, `#F9F9F9` / `#FFFFFF` in light mode), crisp 1px hairline rules, classic serif headings, and tabular monospace metrics, punctuated by soft Notion-style pastel accents (blue, green, amber, coral, and lavender) for categories, status pills, and progress highlights.

## Colors

The base workspace uses neutral grayscale (`#131313` dark surface, `#FFFFFF` primary, `#E2E2E2` text, `#474747` hairline borders) for distraction-free focus, paired with soft Notion-inspired pastel tokens (`pastel-blue`, `pastel-green`, `pastel-amber`, `pastel-coral`, `pastel-purple`) for category dots, status pills, and Saving Rank badges.

```yaml
colors:
  cat-study: "#93C5FD"
  cat-health: "#86EFAC"
  cat-saving: "#FDE68A"
  cat-other: "#D8B4FE"
  success: "#86EFAC"
  warning: "#FDE68A"
  rank-unranked: "#919191"
  rank-bronze: "#FDBA74"
  rank-silver: "#CBD5E1"
  rank-gold: "#FDE68A"
  rank-diamond: "#93C5FD"
  light:
    primary: "#000000"
    on-primary: "#E2E2E2"
    primary-container: "#3B3B3B"
    on-primary-container: "#FFFFFF"
    secondary: "#5E5E5E"
    on-secondary: "#FFFFFF"
    secondary-container: "#D4D4D4"
    on-secondary-container: "#1B1B1B"
    tertiary: "#3B3B3B"
    on-tertiary: "#E2E2E2"
    tertiary-container: "#747474"
    on-tertiary-container: "#FFFFFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#410002"
    background: "#F9F9F9"
    on-background: "#1B1B1B"
    surface: "#F9F9F9"
    surface-dim: "#DADADA"
    surface-bright: "#F9F9F9"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3F3"
    surface-container: "#EEEEEE"
    surface-container-high: "#E8E8E8"
    surface-container-highest: "#E2E2E2"
    on-surface: "#1B1B1B"
    surface-variant: "#E2E2E2"
    on-surface-variant: "#474747"
    outline: "#777777"
    outline-variant: "#C6C6C6"
    inverse-surface: "#303030"
    inverse-on-surface: "#F1F1F1"
    inverse-primary: "#C6C6C6"
    pastel-blue-bg: "#D3E5EF"
    pastel-blue-fg: "#183B56"
    pastel-green-bg: "#DBEDDB"
    pastel-green-fg: "#1B4D2E"
    pastel-amber-bg: "#FDECC8"
    pastel-amber-fg: "#6B440B"
    pastel-coral-bg: "#FFE2DD"
    pastel-coral-fg: "#8B231C"
    pastel-purple-bg: "#E8DEEE"
    pastel-purple-fg: "#4B2B6B"
  dark:
    primary: "#FFFFFF"
    on-primary: "#1B1B1B"
    primary-container: "#D4D4D4"
    on-primary-container: "#000000"
    secondary: "#C6C6C6"
    on-secondary: "#1B1B1B"
    secondary-container: "#474747"
    on-secondary-container: "#E2E2E2"
    tertiary: "#E2E2E2"
    on-tertiary: "#1B1B1B"
    tertiary-container: "#919191"
    on-tertiary-container: "#000000"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#131313"
    on-background: "#E2E2E2"
    surface: "#131313"
    surface-dim: "#131313"
    surface-bright: "#393939"
    surface-container-lowest: "#0E0E0E"
    surface-container-low: "#1B1B1B"
    surface-container: "#1F1F1F"
    surface-container-high: "#2A2A2A"
    surface-container-highest: "#353535"
    on-surface: "#E2E2E2"
    surface-variant: "#474747"
    on-surface-variant: "#C6C6C6"
    outline: "#919191"
    outline-variant: "#474747"
    inverse-surface: "#E2E2E2"
    inverse-on-surface: "#303030"
    inverse-primary: "#5E5E5E"
    pastel-blue-bg: "#1E3242"
    pastel-blue-fg: "#93C5FD"
    pastel-green-bg: "#1E3528"
    pastel-green-fg: "#86EFAC"
    pastel-amber-bg: "#3A2E1A"
    pastel-amber-fg: "#FDE68A"
    pastel-coral-bg: "#3F2021"
    pastel-coral-fg: "#FCA5A5"
    pastel-purple-bg: "#2E233B"
    pastel-purple-fg: "#D8B4FE"
```

## Typography

**Playfair Display** brings classic editorial authority to yearly titles and section headers. **Raleway** delivers crisp geometric clarity for Vietnamese UI copy, navigation, and goal lists. **Red Hat Mono** handles all percentages, dates, streak counters, and currency figures with tabular alignment (`tabular-nums`).

```yaml
typography:
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Playfair Display"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Raleway"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Raleway"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0.1px
  body-md:
    fontFamily: "Raleway"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0.15px
  body-sm:
    fontFamily: "Raleway"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.2px
  label-lg:
    fontFamily: "Raleway"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Raleway"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-lg:
    fontFamily: "Red Hat Mono"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop Web uses a persistent 240px left sidebar with a fluid main workspace (`max-w-[1440px]`), organizing the 12-month overview into a balanced 4×3 CSS Grid with 16px gutters. Mobile Android views use a single-column layout (`390px` viewport) with 16px horizontal padding and 48dp minimum touch targets for 10-second check-ins.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Zero drop shadows. Depth is established strictly through tonal surface steps (`surface` → `surface-container-low` → `surface-container` → `surface-container-high`) and 1px hairline `outline-variant` rules. Active states and modals use `surface-container-high` with subtle border contrast rather than glow or blur.

## Shapes

Web cards and inputs follow a crisp minimalist editorial grid with 4px–6px corner radii and hairline borders. Android Jetpack Glance widgets adhere to Android 12+ standards with 20px–24px rounded corners (`rounded-widget`) and 48dp pill/circle touch targets.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  xl: 16px
  widget: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are immediate and restrained. State changes (checkboxes, habit ticks, hover borders) resolve in 120ms; drawers and modal sheets enter in 220ms with deceleration. Nothing loops or pulses decoratively.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is concise, calm, and action-oriented in Vietnamese. Headings use sentence case. Numbers, percentages, and currency (VND) always use tabular monospace formatting (`42%`, `3/4`, `22.5M`). Action buttons name the concrete outcome (`Xuất Wallpaper`, `Check-in hôm nay`, `+ Thêm mục tiêu`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
