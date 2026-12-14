---
name: "Smart Road Intelligence Design System"
description: "A dark-mode-first AI analytics and computer vision SaaS design system inspired by Linear, Vercel, and Stripe, pairing deep navy-charcoal surfaces with electric blue and cyan accents."
---

## Overview

**Smart Road Intelligence** is a precision computer vision and municipal road monitoring SaaS platform powered by YOLOv8. The interface is built for infrastructure engineers, city operations leads, and AI analysts who need immediate signal clarity, high-density telemetry, and effortless visual inspection of road surface imagery.

The visual language blends **Minimalism** with **Subtle Glassmorphism**: deep navy-charcoal tonal layers eliminate harsh glare during extended monitoring sessions, while electric blue and cyan accents direct attention to active AI detections, confidence metrics, and primary actions.

## Colors

The palette anchors on a deep navy-charcoal canvas (`#0F131D` and `#0A0E18`) with stepped slate-navy containers (`#171B26` through `#313540`). Electric blue (`#2563EB` / `#B4C5FF`) drives primary actions and active navigation states, while cyan (`#4CD7F6` / `#03B5D3`) highlights YOLOv8 bounding boxes, telemetry curves, and live inference indicators. Semantic status colors (`success`, `warning`, `error`) are reserved strictly for API health, confidence thresholds, and severity indicators.

```yaml
colors:
  primary: "#B4C5FF"
  on-primary: "#002A78"
  primary-container: "#2563EB"
  on-primary-container: "#EEEFFF"
  secondary: "#4CD7F6"
  on-secondary: "#003640"
  secondary-container: "#03B5D3"
  on-secondary-container: "#00424E"
  tertiary: "#FFB596"
  on-tertiary: "#581E00"
  tertiary-container: "#BC4800"
  on-tertiary-container: "#FFEDE6"
  error: "#FFB4AB"
  on-error: "#690005"
  error-container: "#93000A"
  on-error-container: "#FFDAD6"
  success: "#34D399"
  on-success: "#022C22"
  success-container: "#064E3B"
  on-success-container: "#A7F3D0"
  warning: "#FBBF24"
  on-warning: "#451A03"
  warning-container: "#78350F"
  on-warning-container: "#FDE68A"
  background: "#0F131D"
  on-background: "#DFE2F1"
  surface: "#0F131D"
  surface-dim: "#0A0E18"
  surface-bright: "#353944"
  surface-container-lowest: "#0A0E18"
  surface-container-low: "#171B26"
  surface-container: "#1C1F2A"
  surface-container-high: "#262A35"
  surface-container-highest: "#313540"
  on-surface: "#DFE2F1"
  surface-variant: "#434655"
  on-surface-variant: "#C3C6D7"
  outline: "#8D90A0"
  outline-variant: "#2C303D"
  inverse-surface: "#DFE2F1"
  inverse-on-surface: "#2C303B"
  inverse-primary: "#0053DB"
  shadow: "#000000"
  scrim: "#000000"
```

## Typography

Typography pairs **Sora** for crisp, geometric display and section headings with **Hanken Grotesk** for high-legibility UI controls, tables, and body copy. **Spline Sans Mono** is used for YOLOv8 bounding box coordinates, confidence percentages, API endpoints, and tabular metrics. All numeric metrics, timestamps, and table columns use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Sora"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Sora"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Sora"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Sora"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Hanken Grotesk"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Hanken Grotesk"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Hanken Grotesk"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Hanken Grotesk"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Hanken Grotesk"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a **Desktop-First Persistent App Shell** (`1280px+`) with a collapsible left navigation rail (`256px` expanded, `72px` collapsed) and a `64px` sticky top utility bar. Main content sits inside a fluid 12-column CSS grid with `24px` page padding (`32px` on `xl:`) and `16px`–`24px` card gutters. On tablet and mobile breakpoints (`< 1024px`), the sidebar collapses into a slide-over drawer and multi-column KPI and chart grids stack cleanly to a single column.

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

Hierarchy relies on **Tonal Layering** combined with **Subtle Glassmorphism** and **Low-Contrast Outlines** (`1px solid` using `outline-variant`). Base canvas sits at `surface-dim` (`#0A0E18`), persistent chrome (sidebar and topbar) uses `surface-container-low` (`#171B26`) with subtle backdrop blur (`backdrop-blur-md`), and interactive cards sit at `surface-container` (`#1C1F2A`) with a crisp `1px` border and soft radial accent glow on hover or active selection. Heavy drop shadows are avoided in favor of crisp tonal separation.

## Shapes

Cards, data panels, and upload zones use smooth `12px` (`md`) or `16px` (`lg`) corner radii. Buttons, inputs, and sidebar navigation items use `8px` (`DEFAULT`) radii. Status pills, confidence badges, and user avatars use `full` (`9999px`) pill geometry.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, immediate, and functional. Interactive hover states and button transitions resolve in `120ms`, panel entrances and tab switches decelerate over `220ms`, and detection scanning overlays or counter animations use smooth `ease-out` curves. All animations respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and color.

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

- **Tone:** Technical, precise, and calm. Copy speaks directly to road inspection engineers without marketing hype.
- **Capitalisation:** Sentence case for headings, form labels, and table headers; title case for primary navigation items and product proper nouns (`Smart Road Intelligence`, `YOLOv8`).
- **Terminology:** Use `Pothole Detection`, `Confidence Score`, `Bounding Box`, `Inference`, and `Road Segment` consistently across all views.
- **Actions:** Verb-first action labels (`Start New Detection`, `Analyze Road Image`, `Download Annotated Image`, `Save Configuration`, `Submit Road Report`).
- **Formatting:** Confidence scores always display one decimal place or percentage (`94.8%`), timestamps use `YYYY-MM-DD HH:mm` or concise relative time (`12m ago`), and coordinates use monospace 4-decimal precision.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
