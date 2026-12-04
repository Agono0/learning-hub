# S6-AJ panel harness

Photographs the five S6-AJ page-shell panels (DeadEndsPanel, ExternalLinksPanel,
HeadingAnchorsPanel, HumanIdPanel, HomeCustomizePanel with HomeCardsView and HomeNoteBanner)
without a dev server, after the s6ag pattern.

```bash
cd apps/web
node render-preview/s6aj/build.mjs      # writes bundle.js + panel.css here (git-ignored)
node render-preview/s6aj/shoot.cjs      # 40 shots to /downloads/s6aj, probes to /tmp/s6aj-results.json
node render-preview/s6aj/shoot.cjs home,anchors   # subset
```

Screens (`?screen=`): deadends, external, anchors, humanid, home. Locale and theme come from
`?lang=` and `?theme=`; the S6-AJ lane maps are assigned into the catalogs in entry.tsx because
the generated aggregators only pick the lane up when gen-lane-catalogs runs.

Fixtures live in entry.tsx and cover each panel's real states: dead ends with suggestions and an
exempt group, external links in timeout/ok-with-cross-host-redirect/refused-private/never-checked,
anchors with a long wrapping heading and one refused rename, the human id picker with a prefix
format, and the home arrangement with hidden sections, pinned cards and a linked workspace note.
