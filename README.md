# Tower Design Toolkit: presentation board

**Linking the tools for a high-rise in Downtown Vancouver**
Ruijie Liu and Sinnie Choi · ARCH 540, UBC SALA · fall 2026 · final review 10 December 2026

**Live board:** https://xubynii.github.io/tdtpres/

This is the animated board for our final review of the Tower Design Toolkit, an open-source toolkit built around one shared tower model.

The toolkit itself is at https://ruijieliu6.github.io/tower-design-toolkit/#/start

## Presenting

Open the live link in Chrome or Edge, full screen.

| Key | Action |
|---|---|
| `→` or `Space` | next sentence, then next page |
| `←` | back |
| `S` | script on or off |
| `F` | present mode; `Esc` goes back to practice mode |
| `T` | timer; `R` resets it |
| `B` | play this page's drawing again |
| `H` | pointing hand on or off |

The buttons in the top-right corner do the same things. The bar along the bottom shows the chapters and the time for each page. Click a segment to jump to that page.


## How it is made

| Path | What it holds |
|---|---|
| `index.html` | All pages. Each page is a `<section class="slide">`. Its script is in `aside.notes`, one sentence per step. |
| `css/board.css` | Layout, type (Inter, with Jost for the Rossi quote) and the halftone backgrounds. `--bgk` sets how strong the backgrounds are. |
| `js/board.js` | Paging, steps, chapters, timer, script and present mode. |
| `js/figures.js` | The animated drawings, one `FIGS.<name>` per figure. |
| `js/hands.js` | The cut-out hands that point, tap and pull during the talk. |
| `js/toolbench.js`, `js/toolbench-svg.js`, `js/iso-icons.js`, `js/board1-icons.js` | Diagrams and icons taken from the toolbench site and the competition boards. |
| `js/iterations.js`, `iterations/` | The 50 massing iterations and the scripts that drew them from the Rhino model. |
| `js/pagesources.js` | Builds the "Sources by page" page from each page's source line. |
| `images/`, `video/` | Drawings, cut-out figures and the six recorded demo clips. |
| `tools/`, `vector/`, `people/` | Scripts that trace drawings into SVG and cut out the figures. |
| `adjust.html`, `adjust/` | A review copy of the board, used to place notes and move items on each page. On GitHub Pages it opens, but notes are not saved. |

## Sources and credits

Every page has a source line at the bottom. The last two pages, **Sources and credits** and **Sources by page**, collect them all.

The people and hands are machine-generated halftone figures, not photographs of real people. The Aldo Rossi quote is from *The Architecture of the City* (MIT Press, 1982), p. 29.
