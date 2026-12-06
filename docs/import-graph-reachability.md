# Is a backlog in dead code? Import-graph reachability

A one-page method for answering "are these findings in code a user can actually reach, or in surfaces nobody opens", when all you have is a repository and no telemetry. Written after applying it to the 101 remaining `useExhaustiveDependencies` baseline entries in `apps/web`, where it separated 13 files on the primary tab bar from 3 with no route at all.

## What it answers, and what it does not

It answers: **is this file mounted by a route, and how does a user get to that route** - the app's own navigation, one click from it, by typing a URL, or nowhere.

It does not answer: **does anyone use it**. Reachability is a property of the code, not of behaviour. A page can be reachable and unvisited, or visited hourly. Use it to rule out the "it's all dead code" and "it's all in front of the user" claims, never as a usage number.

## The method

1. **Enumerate the candidate files.** Every `.ts`/`.tsx` under the app's source roots (`apps/web/app` for routes, `apps/web/src` for components, hooks, libs). This is the universe you will classify.
2. **Extract the import edges.** For each file, match `from '…'`, `import '…'`, `import('…')` and `require('…')`. Record the edge only if it resolves to a file inside the universe.
3. **Resolve specifiers.** `@/x` maps to `apps/web/src/x`; a relative specifier resolves against the importing file's directory; probe `''`, `.ts`, `.tsx`, `/index.ts`, `/index.tsx`, `.js`, `.jsx`, `/index.js`. Anything else - `@learning-hub/*`, npm packages - is an edge out of the universe and gets dropped.
4. **Take every route entry as a root.** Not just `page.tsx`: `layout.tsx`, `template.tsx`, `error.tsx` and `not-found.tsx` too. Leaving layouts out is the classic mistake - it reports the app shell, the command palette and the notification bell as unreachable, which is obviously wrong and undermines the whole answer.
5. **Breadth-first from each root, then invert.** Walk the edges and record, for every reachable file, the set of route entries that reach it. Inverting once is what makes per-file answers cheap.
6. **Classify each route against the navigation model.** In this repo `apps/web/src/components/nav.ts` is the single source: entries carry `href`, `group` (`Learn`, `Practice studios`, `Explore`, `Discipline`, `Create & Analyze`) and `primary` (the tab bar). Match a route to a nav entry directly, then with dynamic segments stripped (`/reading/[id]` -> `/reading`), then by first segment.
7. **For routes the nav does not list, look for a link.** Grep the reachable code for `href` and `router.push`/`replace` literals containing the route. This is what separates "one click away" (`/p` from the pages list, `/print` from `/decks`, `/scene` from `/focus`) from "type the URL" (`/pages/designer`, `/design/layouts`).

## The tiers, in the order that matters to a product question

| Tier                   | Meaning                                                                                                                                                                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primary surface        | Reachable from a route marked `primary` in the nav: the tab bar and app shell. Code that runs every session.                                                                                                                           |
| Nav-listed page        | Reachable from a page the navigation lists, but not the tab bar. In front of a user who opens that section. Report the nav group: `Learn` and `Discipline` are the study flow, `Explore` in this repo is the `/online` social cluster. |
| Linked from a nav page | The route is not in the nav, but a nav-reachable file links to it. One click away; counts as live.                                                                                                                                     |
| No in-app link         | A route exists, nothing links to it. The real "nobody gets here by accident" bucket - but check for a dynamic link first (see limits).                                                                                                 |
| No route at all        | No `page`/`layout` entry reaches the file. Not "dead": see limits.                                                                                                                                                                     |

## Limits, stated so the answer is not read as more than it is

- **Static only.** No telemetry, no analytics, no session data. It cannot say a surface is used, only that it can be reached.
- **Barrels and re-exports.** A regex over import statements follows `import { x } from './barrel'` to the barrel, but a barrel that re-exports `export * from './x'` is an edge only if the pattern catches `from '…'` inside it - which it does - while a computed dynamic import (`import('./' + name)`) is missed entirely. So "no static route mounts it" is the claim; "dead" is not.
- **Link detection is a string match.** A link built by concatenation or from a route constant can be missed, which over-reports the "no in-app link" tier. Grep for the bare path as well as the quoted one before believing it.
- **Conditional rendering is ignored.** A component behind a build-time env flag, a feature flag or an `if (canSee)` counts as reachable. For a bug-severity question, that distinction matters separately.
- **Tests are not roots.** A component mounted only by a test shows as "no route", which is correct for this question and easy to misread.
- **`import type` counts as an edge.** Slight over-reach: a type-only import means the file is referenced, not that its code runs.
- **Route normalisation is lossy.** Route groups (`(app)`) are stripped and dynamic segments collapse, so `/reading/[id]` matches a nav entry for `/reading`. That is what you want for "can a user get here", and wrong if you need the exact route.

## The worked example, so the numbers have provenance

Applied to `apps/web` on 6 Dec 2026, over the 101 remaining `useExhaustiveDependencies` "specifies more dependencies than necessary" entries (91 distinct files):

- 13 files on primary surfaces (`/`, `/review`, `/focus`): the GSAP count-up hook, the UI kit's `Tabs`, the quick-review widget, the notification bell, the command palette, the app shell, the focus scene overlays and lifecycle, the generation practice modal, the editor-prefs store, the max-focus notifier.
- 57 on nav-listed pages: `Explore` 32 (almost all the `/online` social cluster), `Learn` 11 (reader, PDF reader, deck controls, interleaving scheduler, energy curve, add-task bar), `Practice studios` 8, `Create & Analyze` 6, `Discipline` 2.
- 10 on routes linked from a nav page: `/p` (8, the pages/notes workspace), `/print` (from `/decks`), `/scene` (from `/focus`).
- 8 behind routes with no in-app link found: `/pages/designer` (4), `/databases` (3, uncertain - a capture panel mentions the path), `/design/layouts` (1).
- 3 files no route mounts: `pages/designer/use-checklist-block.ts`, `tasks/TaskRemindersDialog.tsx`, `lib/use-tracked-title.ts`.

Conclusion it supported: the backlog was not in dead code - about 80 of 101 were in front of a user - but a third of it was in one product area (`/online`), which is a product decision rather than a lint one.
