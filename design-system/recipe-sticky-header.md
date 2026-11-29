# Recipe sticky header and display leading

## Display leading
`semantic.type.display.line` now aliases `foundation.font.line.40` (was 48): Display/Large is 36/40. Applies everywhere the display role is used (recipe name, screen titles). Figma: text style `Display/Large` is bound to variable `type/display/line`, which aliases `font/line/40`.

## Sticky header
Figma: `CRUMBS/Navigation/StickyHeader` (component set, section "10 · Screen chrome & layout"), built from `CRUMBS/Navigation/HeaderSurface`, `CRUMBS/Navigation/HeaderTitle` and the existing `DetailHeader/BackAndShare` buttons. Code: `StickyHeader` in `src/features/recipes/detail-sheets-screen.tsx`.

| State | Surface | Title | Button chips + shadow |
|---|---|---|---|
| Top | 0% | 0% | 100% |
| Stuck | 100% (`surface/subtle` with the `elevation/soft` drop shadow, no stroke) | 100% | 0% (icons stay) |

Padding: status inset + 8 above, 8 below (Figma shows the inset as 64 px), 20 px gutter, 12 px between each 48 px button and the title. The title is one line, centred, ellipsised.

Cross-fade is driven by sheet scroll: surface and chips fade over 90 to 200 px, the title over 130 to 200 px (the sheet reaches the header at about 200 px).

Applied in Figma to the 40 recipe detail frames (page 03). The in-flow `Header` was replaced by an absolutely positioned `Sticky Header` instance (State=Top); the content's top padding went from 64 to 136 so nothing moved. Example: "Recipe · Sticky header (scrolled)" in section 05. The original "NEW HEADER?" frame is left as a reference.
