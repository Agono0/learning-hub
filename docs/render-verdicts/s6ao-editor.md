# S6-AO render sweep: the editor surfaces nobody had drawn

Base: `origin/feat/section-6-product-areas` at `a54125c1`, rebased onto `77929cff` (the tip main named
at 21:08) before the patch was cut. Branch `feat/s6-ao-editor-render`.

The S6 audit (`docs/section-6-acceptance.md`) and `docs/IMPLEMENTATION-STATUS.md` both end on the same
sentence: "the render sweep is DOM-only; ... the mixed-direction editor modules ... are built. Not
browser-rendered." This slice drew them. Nothing here was checked by `next dev`; the box cannot hold
it. Every verdict below is a Chromium screenshot of the real component with the app's own
`app/globals.css`, at 360 and 1280, light and dark, English and Arabic.

## Harness

`apps/web/render-preview/s6ao/` (esbuild entry + `page.html` + `shoot.cjs`, the S6-AG pattern).

```bash
cd apps/web
node render-preview/s6ao/build.mjs
node render-preview/s6ao/shoot.cjs                # all six screens, four variants each
node render-preview/s6ao/shoot.cjs blocks,thread  # or a subset
```

Shots land in `/downloads/s6ao/<screen>-<width>-<theme>-<lang>.png`; the probe (page overflow,
elements outside the viewport, clipped boxes, page errors) in `/tmp/s6ao-results.json`.

Two things the harness has to do that the earlier ones did not:

- **Set `color-scheme` and `data-theme` before the bundle**, exactly as `app/layout.tsx`'s boot script
  does. Without `color-scheme: dark` a native checkbox draws as a solid white square on the dark
  card; that is a harness artefact, not a defect, and it was nearly filed as one.
- **Append `katex.min.css` and copy its fonts beside `panel.css`.** The CSS chain strips the
  `@import "katex/..."` line (no `postcss-import`), so without this every equation draws twice: the
  MathML fallback and the HTML, both visible. Also an artefact, also nearly filed.

Fixtures are `fixtures.ts`: a block tree and a Markdown document that mix English and Arabic in the
same paragraph, both digit styles, a long unbroken URL, a callout, a fence, a table, a footnote and a
three-node flowchart.

## What was rendered

| Screen      | Component                                                                            | Route it stands in for                     |
| ----------- | ------------------------------------------------------------------------------------ | ------------------------------------------ |
| `blocks`    | `components/pages/blocks/BlockEditor.tsx`                                            | the page body editor                       |
| `blocks-ro` | same, `readOnly`                                                                     | a page the reader may not write            |
| `live`      | `components/pages/editor/LivePreviewEditor.tsx` + `SegmentView` + the four renderers | the live-preview note editor               |
| `thread`    | `components/pages/ThreadPanel.tsx` (wired, not the view)                             | comments on the text                       |
| `regions`   | `components/ink/NoteRegionsPanel.tsx`                                                | the note-side ink region panel on `/notes` |
| `cursors`   | `components/collab/RowCursors.tsx`                                                   | other members' carets in a row             |

## Verdicts

**`blocks`, `blocks-ro`.** Renders. Read-only renders as text with no handle menu; no defect found
there. Four defects fixed:

1. **Every row's marker sat on the page's edge, not the text's.** On an Arabic page the bullet, the
   list number and the tick drew at the far right of a 640px row while the English text sat at the
   far left, 600px away; on an English page an Arabic bullet had the same problem mirrored. The row
   now resolves its own direction (`resolveDirection(block.dir, text)`) and the flex row, the marker
   and the textarea all take it, so the marker sits on the edge the words start from.
2. **Code blocks inherited the page direction.** On an Arabic page the code was right-aligned and the
   language chip sat on the wrong side. Code is LTR whatever the page is.
3. **The callout's kind select squeezed its own text.** At 360 the select took 99px of a 296px row
   and left the body 188px, five lines for one sentence. The callout body now wraps and the textarea
   has a 14rem floor, so at 360 the select takes its own line and the words get the full width.
4. **The callout body and the code body now take the row direction** rather than the page's.

**`live`.** Renders. Two defects fixed:

5. **A three-node flowchart drew about 1900px tall at 1280** (`Read -> Recall -> Review` filled the
   page). The SVG is capped at 28rem and centred; it keeps its aspect ratio.
6. **Edges were drawn centre to centre**, so the arrow ran through the target box and struck out the
   node's own label ("Recall" with a line through it). `core/blocks/mermaid-lite.ts` now clips each
   end at the node border. The 12 tests in `blocks-mermaid-lite.test.ts` still pass.
7. **List and task markers in the preview took the page direction**, not the segment's: an Arabic
   bullet in an English document drew at the left edge with its text at the right. `SegmentView`
   now puts `dir` on the list/task row and on the quote.

**`thread`.** Renders. One defect fixed:

8. **The filter counts lost their gap under RTL.** `Open 2` drew as `Open2` and `Resolved 1` as
   `Resolved1`, because `ms-2` on the count resolves to the outside edge once the label and the
   number sit in an RTL line. The chip is an `inline-flex` with `gap-2`, which holds in both
   directions.

**`regions`.** Renders. One defect fixed:

9. **A long label pushed the page number and the unlink button.** At 360 the Arabic label wrapped
   mid-phrase and `Page 3` sat on the first line beside the start of the label. The label is now the
   flexible column (`min-w-0 flex-1 break-words`), the page number and the unlink button are
   `shrink-0`, and the row aligns to the top when it wraps.

**`cursors`.** Renders. No defect. The name labels are drawn only within three seconds of a caret
move (COL-1211), so a still fixture shows the bar and the selection strip and no chip; that is the
rule working, not a fault.

**`thread`, second pass.** One defect fixed:

10. **Comments showed raw actor ids as names.** The panel printed `comment.authorId`, and the
    comments route returned the id unresolved, so a reader saw "u2 Is the ten minutes..." where a
    person belongs. The route now resolves active `workspaceMembers.displayName` (removed members
    are never named, the same rule `handlers/decks/[id]/history/route.ts` follows), both the footer
    discussion and the thread comments carry `authorName`, and `DiscussionComment` gained
    `authorName?: string | null` with `authorId` as the fallback. The shot now reads "Mariam Hassan
    Is the ten minutes..." and "Youssef Nabil قياس بدون قلب البطاقة...".

**`live`, second pass.** One defect fixed:

11. **An inline footnote reference drew as literal `[^1]`.** `PlainRuns` now draws it as the
    superscript the note's own definition uses (`here¹` against `¹ Ebbinghaus, 1885.`), and leaves
    `[^1]` alone inside a code span, where it is code and not a reference.

## Gaps this slice did not close

- **PageWorkspace itself is not drawn.** Each surface above is drawn in a plain `max-w-3xl` column,
  not inside the page workspace's header, sidebar and panels. `PageWorkspace` takes no props: it
  reads the route and fetches the page detail, tree and recents, and every panel around the editor
  fetches its own state, so drawing it needs a fixture set this run did not build. The next pass
  should mount it from `render-preview/s6ao` with a `pages-api` stub that answers the detail, tree
  and recents routes, and shoot the same six variants.
- **The drag-handle gutter is one-sided.** Each row reserves 32px for the handle on the text's start
  edge, so at 360 the text column starts 48px in and ends 16px from the edge. Left as it is: it is
  the affordance's own gutter, and making it symmetric means a layout change on every row. Recorded
  here so the next pass can decide rather than rediscover it.
- The column is the page workspace's own measure (`max-w-3xl`), not its header, sidebar or panels.

## Checks run

- `npx vitest run packages/core/tests/blocks-mermaid-lite.test.ts` (12 passed)
- `cd apps/web && npx vitest run --config vitest.config.ts tests/dom/s6w-note-regions-panel.test.tsx tests/dom/block-editor-readonly.test.tsx` (4 passed)
- 48 screenshots, all read by eye at 360 and 1280, light and dark, en and ar. No page overflowed its
  viewport in any variant (`/tmp/s6ao-results.json`).
- No typecheck: the apps/web partition does not fit this box (the focus slice reported the same kill
  at 1726 MB), and `bun` is not installed here.
