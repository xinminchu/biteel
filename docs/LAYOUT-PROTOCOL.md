# Biteel Layout Protocol v1 (2026-12-29)

Sam's ruling: fix layout once with a shared framework protocol, not
page by page. Every page uses the shared shell (`public/js/shell.js`)
and the single stylesheet (`public/css/biteel.css`). The protocol
lives in the final section of that stylesheet, marked
`LAYOUT PROTOCOL v1`. New pages inherit it; nobody patches layout
in a page-local style block.

## Why this exists (measured root causes)

1. The global table rule made every non-first cell `white-space:
   nowrap` (designed for numeric tables). The services mechanism
   table has long-text columns, so the table grew to 624px (zh) /
   932px (en) inside a 366px card at 390px, and `overflow-x: clip`
   silently cut the right side off. English overflowed even at
   1280px (1040px table in a 988px card).
2. Grid `1fr` tracks have a min-content floor. On the simulator at
   844px landscape, one wide card pushed the whole row to 895px,
   off the right edge.
3. Page-level `scrollWidth` passed in both cases because of
   `overflow-x: clip` — measuring only the page is not acceptance.
   Clipped elements must be measured too.

## The five rules

- **P1 Containers fit.** Media scales to `max-width: 100%`; cards,
  grids, header, footer, and form controls carry `min-width: 0` and
  `max-width: 100%`. Nothing is wider than the viewport.
- **P2 Long words wrap.** Paragraphs, list items, table cells, KPI
  numbers, and footer text use `overflow-wrap: anywhere`. Text
  wraps; it never clips and never pushes its container wider.
- **P3 Grids shrink.** Every grid track is `minmax(0, 1fr)` (fixed
  side columns keep their budget), and grid children get
  `min-width: 0`. Content can always shrink to fit.
- **P4 Tables have a column budget.** `table-layout: fixed`,
  `max-width: 100%`. Numeric tables keep right-aligned nowrap
  numbers. Text tables (`.mech-table`, `.rhythm`, `.text-table`)
  wrap every cell, left-aligned, with explicit column widths;
  on phones the font and padding step down and columns keep their
  budget — essential columns are never dropped and no table is
  ever hidden inside an `overflow-x: auto` scroll strip.
- **P5 Nav and chips wrap.** Top nav, filter chips, TOC chips, and
  buttons use `flex-wrap` / normal white-space. No horizontal
  scroll strips anywhere, including inner containers.

Standing rules that also apply: phone pages never scroll
horizontally (whole page and inner containers); long pages keep
the parent theme and mid-page navigation; light backgrounds;
American English.

## Acceptance (mechanical, every layout change)

Run both, from the repo root:

```bash
node tests/smoke.mjs        # static protocol assertions
# serve public/ on :8919, then:
node tests/layout-audit.mjs # real renders, exits 1 on any failure
```

The audit renders every page (index, forecast, prices, simulator,
schedule, ops, roles, services, about) in Chinese and English at
390x844, 844x390 landscape, and 1280x900, with the site-setup
panel opened, and fails on: page `scrollWidth > innerWidth`, any
inner horizontal-scroll container, any element whose right edge
passes the viewport (clipped content), clipped cell/button text,
single-character table columns, and JS errors. A fix is done only
when the audit is green at all three widths in both languages —
source inspection and HTTP 200 are not acceptance.
