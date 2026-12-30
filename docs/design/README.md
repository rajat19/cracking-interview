# Design language: build Night Shift

**Recommendation: build Direction A, Night Shift, in `feat/design-system` (#10).** It is the only direction where the three signature experiences feel like one place. The constellation needs a night sky, the problem page needs an IDE, and the editorial serif keeps it from looking like another LeetCode clone.

| Direction | Feel | Verdict |
|---|---|---|
| [A · Night Shift](tokens-night-shift.html) | Dark ink, one phosphor per category, serif reads and mono measures, faint grain, View Transitions | **Build it** |
| [B · Transit](tokens-transit.html) | Light-first signage, heavy rules, one grotesk, colour only for routes | Clearest, least memorable; its line-colour discipline is already the Night Shift series palette |
| [C · Riso](tokens-riso.html) | Two-ink zine, overprint, halftone, springy stickers | Most joyful; also prototyped ([sky](constellation.html?skin=riso), [problem](problem.html?skin=riso), [Blind 75](metro.html?skin=riso)). Ship it later as an opt-in skin, not the default |

## Why Night Shift

- **One metaphor carries the product.** Glow means solved, flicker means review due, dim means not yet. The same states drive the sky, the metro map, the hint ladder and the problem header, so progress reads the same everywhere.
- **It fits how people prepare.** Prep happens at night, in long sessions, mostly reading code. Ink surfaces and mono data suit that. Day shift (light) is a printed star atlas, not an afterthought.
- **It stays calm with 201 problems.** Each screen uses one accent, and difficulty is shown as magnitude (dot size and pips) rather than traffic-light colours. That leaves room for data-dense views.
- **It passes AA in both themes.** Every text pair on the [token sheet](tokens-night-shift.html) is checked live, and so are the ten series colours (3:1, non-text).
- **It is cheap on the platform.** It needs CSS custom properties, one SVG grain tile, `@view-transition`, and three Google fonts. No new runtime dependencies.

## Riso, prototyped as a skin

Riso is `riso.css` layered over the same three pages. It is about 200 lines: it redefines the shared token names and restyles each component, and the data, keyboard model and list views stay untouched. The metro map is arguably better in Riso, because tracks print as outlines and get inked in as you solve. On the problem page, though, the halftone, stickers and wobble compete with code during a 45-minute session, so Riso stays a skin rather than the default. The cheap part is the lesson: if #10 keeps token names skin-neutral (`--bg`, `--text`, `--accent`, `--l-*`, `--glow`) and keeps component styles on tokens, Riso can ship later as an opt-in theme for roughly the cost of this file.

## What #10 should carry over

1. `nightshift.css` tokens become the Tailwind theme (`hsl(var(--…))` today; swap to these hex variables). Drop daisyUI, keep shadcn/ui primitives, and load fonts with `next/font` (Instrument Serif, Newsreader, JetBrains Mono).
2. Category accent comes from `data-cat` on a layout root, so components only ever use `--accent`.
3. **View Transitions in Next.js:** the App Router navigates client-side, so cross-document `@view-transition` will not fire. Use React's `<ViewTransition>` (Next 15 `experimental.viewTransition`) or wrap `router.push` in `document.startViewTransition`. Keep the names from the sheet: `masthead`, `problem-title`, `statement`, `code`, `notes`.
4. Keyboard models to keep: Enter zooms a pattern, arrow keys move spatially between stars or along a line, Space marks solved, H climbs a hint, F enters focus, and Esc backs out. Every map has a list view (catalogue, timetable) with the same data.
5. Respect `prefers-reduced-motion`: no flicker, no zoom tween, no cross-document transition.

**Risks:** dark-first can tip into "hacker" cliché, so the serif and the warm text colour do the work of keeping it editorial; don't drop them. The constellation is SVG, which is fine at 201 stars; past about 1,000 it should move to canvas.

## Run it

```bash
python3 -m http.server 4321 --directory docs/design
```

Open http://localhost:4321. Regenerate the data after content changes with `node docs/design/extract-data.mjs`. That writes `data/dsa.json`: titles, tags, difficulty, complexity and a primary pattern for all 201 DSA problems, the Blind 75 list, and the full statement and code for the featured problem. Progress is seeded demo data in `localStorage`. Use "Start from zero" in the sky's catalogue to clear it.
