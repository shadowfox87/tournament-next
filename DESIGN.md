---
name: Omega Hub
description: The web lobby of YGO Omega, a free Yu-Gi-Oh! simulator, dark only, with one cyan accent and chamfered shapes.
colors:
  space-000: "#090b12"
  surface-100: "#10131d"
  surface-200: "#181c28"
  surface-300: "#222636"
  surface-400: "#2e3346"
  steel: "#1e3f62"
  steel-edge: "#3d6894"
  line: "#262b3b"
  line-mid: "#40475e"
  line-strong: "#9fabc2"
  ink: "#f1f3f9"
  ink-dim: "#cad0de"
  ink-muted: "#afb6c7"
  cyan: "#5bbfcd"
  cyan-on: "#05121c"
  cyan-lift: "#88d2de"
  ground-cyan: "#0f2b30"
  cyan-glow: "#00fdff"
  violet: "#bfa5ff"
  violet-on: "#100720"
  violet-lift: "#ccbaff"
  ground-violet: "#281f3d"
  ember: "#ff9858"
  ember-on: "#1d0901"
  ground-ember: "#371e10"
  gold: "#efd17e"
  gold-on: "#1a1405"
  azure: "#3d5fc9"
  crimson: "#d02940"
  crimson-lift: "#ff9fa2"
  win: "#98f59c"
  loss: "#ff7c77"
  draw: "#aab4c3"
  ladder-tcg: "#3fcf7a"
  ladder-genesys: "#ea5fc0"
  series-1: "#56b4e9"
  series-2: "#e8693a"
  series-3: "#f0e442"
  series-4: "#3d8fe0"
  series-5: "#e69f00"
  series-6: "#cc79a7"
  tier-iron: "#a7acb3"
  tier-bronze: "#e3a072"
  tier-silver: "#c3cbd8"
  tier-gold: "#efd17e"
  tier-platinum: "#6bcf9d"
  tier-diamond: "#5fa1f3"
  tier-master: "#d476cd"
  tier-omega: "#00fdff"
  type-normal: "#b8a516"
  type-effect: "#c6471f"
  type-ritual: "#1176af"
  type-spell: "#129348"
  type-trap: "#c3218d"
  type-fusion: "#5215a9"
  type-synchro: "#d6d8d8"
  type-xyz: "#1b1b22"
  type-link: "#1729a7"
typography:
  display:
    fontFamily: "Figtree, system-ui, -apple-system, sans-serif"
    fontSize: "60px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Figtree, system-ui, -apple-system, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1.1
  headline-sm:
    fontFamily: "Figtree, system-ui, -apple-system, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.15
  title:
    fontFamily: "Figtree, system-ui, -apple-system, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1.2
  lead:
    fontFamily: "Figtree, system-ui, -apple-system, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: "28px"
  body:
    fontFamily: "Figtree, system-ui, -apple-system, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "24px"
  body-strong:
    fontFamily: "Figtree, system-ui, -apple-system, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: "24px"
  body-sm:
    fontFamily: "Figtree, system-ui, -apple-system, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
  caption:
    fontFamily: "Figtree, system-ui, -apple-system, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  action:
    fontFamily: "Figtree, system-ui, -apple-system, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.01em"
  action-lg:
    fontFamily: "Figtree, system-ui, -apple-system, sans-serif"
    fontSize: "17px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
  label:
    fontFamily: "Space Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
    letterSpacing: "0.12em"
  label-strong:
    fontFamily: "Space Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: "16px"
    letterSpacing: "0.12em"
  label-sm:
    fontFamily: "Space Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: "14px"
    letterSpacing: "0.12em"
  data:
    fontFamily: "Space Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
  figure-lg:
    fontFamily: "Oxanium, Chakra Petch, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "\"tnum\""
  figure:
    fontFamily: "Oxanium, Chakra Petch, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "\"tnum\""
  wordmark:
    fontFamily: "Michroma, Eurostile Extended, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.1em"
rounded:
  none: "0px"
  xs: "2px"
  round: "9999px"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-5: "20px"
  space-6: "24px"
  space-8: "32px"
  space-10: "40px"
  space-12: "48px"
  space-16: "64px"
  gutter: "40px"
  section: "48px"
components:
  button-primary:
    backgroundColor: "{colors.cyan}"
    textColor: "{colors.cyan-on}"
    typography: "{typography.action}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "40px"
  button-primary-large:
    backgroundColor: "{colors.cyan}"
    textColor: "{colors.cyan-on}"
    typography: "{typography.action-lg}"
    rounded: "{rounded.none}"
    padding: "0 32px"
    height: "52px"
  button-secondary:
    backgroundColor: "{colors.surface-100}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-300}"
  button-small:
    typography: "{typography.action}"
    padding: "0 12px"
    height: "32px"
  button-danger:
    backgroundColor: "{colors.crimson}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "40px"
  input:
    backgroundColor: "{colors.surface-200}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    height: "40px"
  card:
    backgroundColor: "{colors.surface-100}"
    textColor: "{colors.ink-dim}"
    rounded: "{rounded.none}"
    padding: "20px"
  panel:
    backgroundColor: "{colors.surface-100}"
    textColor: "{colors.ink-dim}"
    rounded: "{rounded.none}"
    padding: "24px"
  panel-featured:
    backgroundColor: "{colors.steel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "24px"
  chip:
    backgroundColor: "{colors.surface-200}"
    textColor: "{colors.ink-dim}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.none}"
    height: "24px"
  chip-live:
    backgroundColor: "{colors.crimson}"
    textColor: "{colors.ink}"
  tab:
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    height: "44px"
  tab-active:
    textColor: "{colors.ink}"
  table-header:
    backgroundColor: "{colors.surface-200}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label-sm}"
  row-selected:
    backgroundColor: "{colors.ground-cyan}"
  avatar-initials:
    backgroundColor: "{colors.azure}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
---

# Design System: Omega Hub

## Overview

**Creative North Star: "The Duelist's Lobby"**

Omega Hub is the room players walk through between duels: where they check the meta, their own numbers, their decks and the next tournament before going back to the game. Like a good game lobby, it is calm in its surfaces and lively in its details. The ground is deep graphite-navy and dark only; one cyan accent carries every action; shapes are crisp, chamfered plates that read as a game client rebuilt by a current studio.

Data screens (standings, statistics, decklists) are dense and exact, because the ranked player reading them wants the numbers, not decoration. Personality lives at the edges: two host characters, KurAI and ShirAI, speak in short lines; one hard azure plate sits under the primary button; and each section of the site takes its own accent for navigation and highlights. About 60% of any page is neutral ground, 30% is panel and hairline structure, and 10% is accent.

The system rejects softness: no rounded cards, no blurred shadows on surfaces, no gradients on controls, no emoji. Contrast is set by APCA targets and checked against WCAG, and every colour that carries meaning is checked under colour-blindness simulation.

**Key Characteristics:**
- Dark only, on a graphite-navy ground (`space-000`) with surfaces that step up in lightness.
- One control colour, cyan; one section accent per page on top of it.
- Corners cut at 45° instead of rounded; 1px hairlines for structure, 2px cyan edges for selection and focus.
- Three type families in fixed lanes: Figtree for words, Space Mono for labels, Oxanium for figures.
- Flat at rest: depth comes from surface steps, with one hard offset and one soft shadow for floating layers.
- Two host characters in full colour, used sparingly.

## Colors

A neutral graphite-navy ramp carries the page, cyan carries every action, and three section accents (violet, ember, gold) mark where the reader is.

### Primary
- **Lobby Cyan** (`cyan`): the brand cyan, softened from the logo so it can fill a control. The primary button, links, the active tab underline, the selected-row bar, focus outlines and the reader's own rating. Dark text sits on it (`cyan-on`). Small cyan text inside body copy uses `cyan-lift`; selected rows, segments and option cards are filled with its tint (`ground-cyan`).
- **Logo Light** (`cyan-glow`): the full-strength cyan of the logo. A light only: the live dot, the Omega tier gem and presence "ready". Never a fill or text.

### Secondary
- **Community Violet** (`violet`): the messenger, forum, friends, reactions and the ShirAI host. A fill with dark text (`violet-on`); `violet-lift` for text and icons; `ground-violet` as its tint.

### Tertiary
- **Tournament Ember** (`ember`): tournaments, open registration, streaks, and the Featured and New badges. Dark text on it (`ember-on`); `ground-ember` as its tint. Never errors, never value.
- **Value Gold** (`gold`): coins, prices, first place, titles, the numbers in section strips, the warning tone, and the KurAI host. Dark text on it (`gold-on`).

### Neutral
- **Deep Space Ground** (`space-000`): the page ground. Everything sits on it.
- **Graphite Panel** (`surface-100`): cards, panels, the nav and chart plots.
- **Raised Well** (`surface-200`): inputs, table headers, chips and wells inside a card.
- **Hover Step** (`surface-300`) and **Pressed Step** (`surface-400`): state fills, one lightness step each.
- **Client Steel** (`steel`, edged in `steel-edge`): the game client's steel-navy panel, kept for the one featured element on a page.
- **Logo Azure** (`azure`): the hard offset plate under the primary button and the fill behind avatar initials.
- **Ink** (`ink`, `ink-dim`, `ink-muted`): headlines, names and numbers; body copy; labels and meta.
- **Hairlines** (`line`, `line-mid`, `line-strong`): rules and grid gaps; card and field edges at rest; control borders that must reach 3:1.

### Status and data
- **LIVE and destructive** (`crimson`), with `crimson-lift` for error text.
- **Results:** `win`, `loss`, `draw`, always with W, L or D or the word.
- **Ladders:** `ladder-tcg` and `ladder-genesys`.
- **Charts:** `series-1` to `series-6`, based on the Okabe-Ito palette, in that order.
- **Tiers** (`tier-iron` to `tier-omega`) and **card types** (`type-normal` to `type-link`) are only for tiers and card types, and always come with their name.

### Named Rules
**The One Control Colour Rule.** Cyan is the only colour for actions everywhere. Each page adds one section accent for navigation and highlights: cyan for ranked and statistics, ember for tournaments, violet for community, gold for value. Never a second brand colour.

**The Never Colour Alone Rule.** Every state carries a second cue: results their letter, presence a shape, tiers their name, LIVE its label and dot, errors an icon and a sentence. When two colours must be told apart, they differ in lightness, not only in hue.

**The Colour-Blind Mode Rule.** A complete colour-blind mode is a product requirement. Every colour that carries meaning (results, card frames and types, tiers, banlist limits, chart series) needs its colour-blind value. The one swap defined so far turns win and loss into blue (`#85c3ff`) and orange (`#fd923e`), a pair that stays apart in every simulation; the rest of the mode is still to be designed.

## Typography

**Display Font:** Figtree ExtraBold (with system-ui)
**Body Font:** Figtree (with system-ui)
**Label/Mono Font:** Space Mono (with ui-monospace)
**Figures Font:** Oxanium (with Chakra Petch)

**Character:** friendly and legible words in Figtree, with a slight HUD edge from the mono labels and the chamfered Oxanium figures.

### Hierarchy
- **Display** (800, 60px, 1.05, -0.02em): the one hero line per page, sentence case, a handful of words. Never past 72px.
- **Headline** (800, 32px, 1.1): page titles. **Headline small** (800, 26px, 1.15): section headings and dialog titles.
- **Title** (800, 20px, 1.2): card and panel titles.
- **Lead** (400, 18px / 28px): the line under a hero.
- **Body** (400 and 700, 15px / 24px): body copy. **Body small** (13px / 20px): second lines. **Caption** (500, 12px / 16px).
- **Action** (700, 13px): button labels; **large action** (800, 17px) for 52px buttons.
- **Label** (Space Mono, 12px or 11px, 0.12em, uppercase): eyebrows, tabs, nav links, segments, chips, table headers, field labels and timestamps. Passcodes, handles and counts keep their case.
- **Figure** (Oxanium 700, tabular): 40px in stat cells, 24px for Elo, ranks and scores in rows; also avatar initials and error codes.
- **Wordmark** (Michroma): only beside the logo.

### Named Rules
**The Lanes Rule.** Each family keeps its lane: Oxanium never sets a sentence, mono never sets a paragraph, and Figtree never sets a label.

**The No Capitals Rule.** Titles and buttons are sentence or title case. Only mono labels are uppercase, and they never drop below 11px or lose their tracking. Hierarchy comes from size and family, not from colour or capitals.

## Layout

Pages sit in a centred column up to 1280px wide, with 40px side gutters (16px below 720px) and 48px between page sections. Between 1366px and 1620px the column narrows to the viewport minus 340px so the ad rails clear the content.

Spacing runs on a 4px scale: 12px row padding and gaps between buttons, 20px card padding, 24px panel padding and grid gaps (16px on phones), 32px between panels, 64px around heroes.

Figure rows (stat grids, fact grids, tables) are hairline grids, a 1px gap over the line colour, never separate boxed tiles. Tables are dense, right-align numeric columns, and have no zebra striping. Layouts reflow at 640px, 768px and 1280px; below 1280px the top navigation folds into a drawer from the right. Components that live in sidebars respond to their own width, not the viewport's.

Controls are never sized to their English label, because the interface ships in English and Portuguese.

## Elevation & Depth

The interface is flat at rest. Depth comes from surface steps and hairlines: panels are `surface-100` blocks with a 1px edge on the ground, and nested elements step up one surface shade at a time. Selection is drawn as an edge, never a raised surface.

### Shadow Vocabulary
- **Azure offset** (`4px 4px 0 #3d5fc9`): the primary button at rest, a hard, blur-free plate drawn as a drop-shadow so it follows the chamfer. On hover it shrinks to `2px 2px 0` as the button slides into it; on press the button lands flat.
- **Lift** (`0 16px 40px rgba(0, 0, 0, 0.5)`): floating layers only: menus, lookup results, the chat dock, dialogs and the nav drawer. Dialogs and the drawer also sit over a dark scrim with a 10px backdrop blur.
- **Live glow** (`0 0 10px rgba(0, 253, 255, 0.6)`): only the live dot and a live bracket match.
- **Focus ring** (`0 0 0 2px #090b12, 0 0 0 4px #5bbfcd`): focus on unchamfered elements; chamfered controls use a 2px cyan outline offset by 3px.
- **Edges as selection:** the active tab's 2px cyan underline (`inset 0 -2px 0`), and the 2px cyan bar on the left of a selected row (`inset 2px 0 0`).

### Named Rules
**The Flat Surfaces Rule.** Cards and panels never take a drop shadow. Only the primary button's plate, floating layers and the live dot cast anything.

The page ground carries a faint cyan haze at top left and a violet one at top right. A 24px dot field appears only behind heroes and empty art.

## Shapes

Corners are square or cut at 45°, drawn with clip-path. Controls cut two opposite corners, top-left and bottom-right, like the game client: 6px on chips, tier badges and small icon buttons; 8px on buttons, inputs and segments; 12px on large buttons. Containers cut a single notch at the top-right: 12px on cards and tiles, 16px on panels, dialogs and the profile header.

Edges are 1px hairlines at rest and 2px for selection and focus. Avatars are square. The only round shapes are presence dots, the live dot, and the 2px ends of data bars, result pills and count boxes.

### Named Rules
**The Cut Corner Rule.** Nothing is rounded except presence dots, the live dot and data-bar ends. Two opposite cuts on controls, one notch on containers.

## Components

### Buttons
Chamfered plates with the top-left and bottom-right corners cut.
- **Primary:** cyan on the azure offset plate, at most one per view.
- **Secondary:** a light-steel edge and a fill that lifts one step on hover and another on press.
- **Ghost:** bare until hover. **Danger:** crimson; danger-outline when destruction isn't the point of the screen.
- **Sizes:** 52px (large, 12px cut), 40px (default), 32px (small, 6px cut). Icon buttons are square and always carry an aria-label.

### Inputs / Fields
- **Style:** a chamfered `surface-200` plate, 40px tall, with a mono label above and one line of help below.
- **States:** the edge is `line-mid` at rest, `line-strong` on hover and 2px cyan on focus. Help turns gold for a warning.
- Units and ranges go in the hint or in a prefix or suffix inside the plate, never in the placeholder.

### Cards / Containers
- **Corner Style:** one notch at the top-right (12px on cards, 16px on panels).
- **Background:** `surface-100` with a 1px edge; one `steel` panel per page holds the featured item.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Internal Padding:** 20px on cards, 24px on panels (16px on phones). Titles are 20px Figtree ExtraBold with a mono provenance stamp and any actions on the right.

### Chips and badges
- **Style:** mono labels 24px tall with a 6px cut, edged in their tone over `surface-200`.
- **State:** filled only for the single most important status in a set. LIVE chips are always filled crimson with a blinking dot. Tier badges pair a gem in the tier colour with the tier name.

### Navigation
- **Top bar:** logo, wordmark, mono links and right-hand actions. The current link is white over a 2px cyan underline; hover lifts text colour only. Below 1280px the links fold into a right-side drawer up to 360px wide.
- **Tabs:** 44px mono labels over a hairline, sharing the width. **Segmented controls:** up to five chamfered mono options, the pressed one on a 2px cyan edge.

### Tables
Dense, with a `surface-200` mono header, hairline rows and no zebra striping. Numeric columns align right in tabular figures. The selected row gets the cyan tint and the left bar. A roomy variant uses 64px rows for ledgers.

### Dialogs
A native modal notched at 16px, up to 1040px wide: eyebrow, 26px title, body, and a footer with the hint on the left and actions on the right, primary last. Confirmation dialogs are 520px.

### Section heads
An eyebrow (small accent square, mono label, rule, provenance stamp) above titles. Numbered strips ("01", "02") pair a gold number, a mono label, a rule to the edge and a source stamp such as "Season 7".

### Avatars and presence
Square, never round, on a hairline edge. Without an image they show Oxanium initials on azure. A user's own avatar shows unfiltered. Presence dots are the only circles: away is a crescent and busy a barred dot.

### Host lines (signature)
The two hosts speak through a character line: a full-colour die-cut sticker overlapping a notched box with the host's name and one or two sentences. At most one per page, never inside forms, tables or charts, and never the only place a rule or an error is stated. Empty states say what is missing and what will fill it.

### Card scans and decklists (signature)
Card scans keep the game's 59:86 ratio, with a ×N copies badge and the banlist limit or Genesys points in the corner. When a scan is missing, a plate in the card's frame colour shows its name. Decklists switch between scans and a written list split into Monsters, Spells and Traps.

### Forum category blocks
Three per row, compact enough that six fit on one screen. Background art sits behind a radial veil that opens on hover, when the frame lights up in the category accent and the block rises 4px.

## Do's and Don'ts

### Do:
- **Do** keep cyan as the only control colour, and add one section accent per page for navigation and highlights.
- **Do** build every surface from the neutral steps, and change state by one step of lightness, not by a new hue.
- **Do** cut corners: two opposite corners on controls, one top-right notch on containers.
- **Do** use 1px hairlines for structure and 2px cyan edges for selection and focus.
- **Do** keep focus visible on every interactive element as a 2px cyan outline offset by 3px.
- **Do** set every number in Oxanium with tabular figures and format it the way players read it: "1 842" Elo, "58.3%", "240–163–9".
- **Do** pair every win, loss, presence or status colour with a letter, word or shape.
- **Do** state provenance next to figures ("Updated 19:42", "4,812 games").
- **Do** show the hosts in full colour, and give any other decorative art a duotone with a cyan or indigo wash.
- **Do** give every meaningful colour a value in the colour-blind mode.

### Don't:
- **Don't** round anything except presence dots, the live dot and the ends of data bars (2px).
- **Don't** use drop shadows on cards or panels.
- **Don't** type text in capitals; only mono labels are uppercase.
- **Don't** tell two states apart by hue alone.
- **Don't** use the full-strength logo cyan (`cyan-glow`) as a fill or as text. It is only a light.
- **Don't** add gradient slabs, inner glows, bevels, emoji, outline icons or stock photos.
- **Don't** size a control to its English label, because the interface is translated.
