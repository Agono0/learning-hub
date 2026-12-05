# The focus page, and three answers to "what is this page for"

`/focus` is not unclear because of how it looks. It is unclear because it is seventeen sections
that are each their own idea and none of them is declared the point. This pass photographs the page
as it ships, then three directions, each a different answer to the same question, at the size a
person actually opens it: 390px, dark and light, English and Arabic.

Built from `origin/main` e53b3106d, shot by `apps/web/render-preview/shoot.mjs --preset
focus-directions`.

```bash
cd apps/web
node render-preview/build.mjs focus-directions      # panel.css + focus-directions-bundle.js
node render-preview/shoot.mjs --preset focus-directions --out /tmp/focus
```

Output: `/tmp/focus/focus-directions/<direction>-<lang>-390-<theme>.png`. The preset's `themeMode`
is `both`, because `app/layout.tsx` sets `data-theme="atelier"` in light and dark alike, so atelier
(warm ink, clay accent) is what a person sees on their phone in either mode.

## What was measured

The probe turns the brief's own test into a number: **where the first primary action sits**, measured
from the top of the document at 390px. One phone screen is 844px.

| Direction   | First primary action  | Cards | Buttons | Page height |
| ----------- | --------------------- | ----- | ------- | ----------- |
| as it ships | **1133px**            | 8     | 61      | **4495px**  |
| One block   | 331px                 | 2     | 8       | 844px       |
| Today       | 361px                 | 2     | 6       | 844px       |
| Lock-in     | 389px (421 in Arabic) | 2     | 8       | 844px       |

The shipped page is 5.3 phone screens tall and nothing that starts a session is inside the first one.
The three directions each fit a whole decision on the first screen.

## The three directions

Each is a different answer to "what is this page for", not a restyle of the same stack.

| Name          | The page is…   | What it changes                                                                                               |
| ------------- | -------------- | ------------------------------------------------------------------------------------------------------------- |
| **One block** | the block      | One task, one length, one Start; the clock replaces the form when it runs. Everything else is a quiet row.    |
| **Today**     | the day        | The plan is the spine: a block joins today's plan, the next block is the only press, the clock opens from it. |
| **Lock-in**   | the commitment | What is allowed while you work, for how long, then it holds. The timer is what enforces the commitment.       |

The copy is prototype copy, written in both languages inside the harness
(`apps/web/render-preview/focus-directions.tsx`); the chosen direction's strings move into the i18n
catalogs before it ships. Nothing in them invents a number: a panel with no data says it has none,
which is the rule the coherence and flow cards currently break (#2258, #2261).

## What is a named source and what is not

Each direction now runs its state change through the app's motion registry instead of a CSS class
swap, so the press and the change are one movement. Per piece:

| Piece                                        | Source                                                        | Component                                                       | Where on the page                                                                    | The job it does                                                                                               |
| -------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Idle → running switch                        | Framer Motion, through `apps/web/src/motion`                  | `MotionSurface` (`focus.page`) + `AnimatePresence` + `motion.div` | wraps the body of every direction; the block swaps to the clock, today's row becomes the running row, lock-in closes | makes the one state change the page promises legible as a change, not a re-render jump                        |
| Press feedback on the one primary action     | app motion registry (`Press` in `apps/web/src/motion`)         | `Press` wrapper on Start / End early / Pause                     | the single primary button per direction                                              | confirms the press before the state swaps, so the reader never presses twice                                   |
| Card and panel structure                     | app kit                                                       | `Card`, `Panel`, `Button`, `PageHeader`                          | the block, today's plan card, the commitment card, the quiet rows                     | the page's structure, on the app's tokens and in both themes                                                   |
| The countdown digits                         | app kit today, hand-rolled `<span>` timer                     | n/a                                                              | the running clock                                                                     | a number that changes every second, printed as text                                                           |

Not used, and why:

- **React Bits `SplitText`** is now imported from `apps/web/src/components/reactbits/SplitText/SplitText.tsx`
  (taken from `feat/adopt-component-sources`, not copied a second time) and reveals the block title at
  the moment the block starts, in all three directions. In English it splits to chars; **in Arabic it
  splits to words**, because splitting Arabic to characters breaks the cursive joins. The Arabic
  running renders are the proof: the title keeps its shaping and stays selectable.
- **Magic UI `BlurFade`** is not used here: the redesign removes the long list, so there is no fixed
  chrome with a list continuing under it. If the chosen direction keeps a scrolling history, it goes
  on that seam.
- **Motion Primitives** is not installed and nothing here needs a primitive that `AnimatePresence`
  does not already do.
- **three.js** is not earned on this page. The page's job is to remove choices; a 3D element would add
  a thing to look at, which is the opposite of its job. Saying that plainly is the honest answer, not
  bolting one on.
- **GSAP** is not earned either: Framer Motion already owns the entrance and the state change, and two
  animation engines on one screen is a defect, not adoption.

## Limits

- The renders are the **idle, first-run state**, plus the running state of each direction in both
  languages (`*-running-en-*.png`, `*-running-ar-*.png`). Wrap-up and Max Focus are not designed in any
  direction yet.
- The harness answers every `/api` call 404, so these prove the first-run reading, not the populated
  one.
- Prototype copy is not catalog copy; no i18n key exists for these strings yet.
