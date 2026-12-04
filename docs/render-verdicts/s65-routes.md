# Render verdicts: capture/share, arena-3d, weakness (S4-S65)

The three routes `docs/render-shots.json` still listed as unrun. Built on `048858496` (the tip of
`feat/section-4-design` after S61) plus the fixes in this slice. Harness: `apps/web/render-preview`.

Two new entries were added to the harness for this: `weakness-entry.tsx` / `weakness.html` and
`arena-3d-entry.tsx` / `arena-3d.html` (the latter drives the page's own setup, duel and summary
buttons, with reduced motion and a 4.2 s settle so the canvas and the GSAP reveals land). Presets
`weakness` and `arena-3d` in `presets.mjs`, plus `app/capture`, `app/weakness` and `app/arena-3d`
in `build-css.mjs` so the Tailwind pass covers the three routes.

Shooting: a python `http.server` on 8123 plus
`node render-preview/shoot.mjs --preset <name> --widths 360,1280 --base http://127.0.0.1:8123 --out DIR`.
Widths are 360 and 1280 (the manifest asks for a narrow and a wide shot; 360 rather than the 390 the
capture slice used). Each state runs light and dark, English and Arabic.

The probe in the presets reports, per shot: raw catalog keys in the DOM, Latin words on an Arabic
page, page errors, sideways scroll, and for every `ProgressBar` the drawn fill against `aria-valuenow`
and the numbers printed beside it. It fails a shot only on a drawn/aria mismatch; printed numbers are
listed for reading by eye.

Totals: 24 weakness shots, 16 capture/share shots, 24 arena-3d shots, 64 in all. Sideways scroll 0,
raw keys 0, page errors 0 after the arena entry stubbed its missing API routes. The only console error
left is one 404 for a resource the harness does not serve (favicon).

| route                                                                           | verdict  | what it looked like, what was found                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/capture/share` (outbox with waiting and failed items, and loaded share sheet) | rendered | English and Arabic both read in full, no raw key, no sideways scroll at 360 or 1280, light and dark. Found and fixed: the initial refusal status line was frozen into state before the stored locale loaded, so it stayed English on the Arabic page. `Arrived` now takes an optional `refusalWith` (set through an `arrivedOnce` wrapper) and the Callout re-words it with the live `t`; re-shot, Arabic reads correctly. Read by eye: `share-outbox-en-360-light`, `share-outbox-ar-1280-dark`, `share-loaded-ar-360-dark`, `share-outbox-en-1280-dark`. |
| `/arena-3d` (setup, duel, summary)                                              | rendered | All three states ran clean in both languages at both widths. Progress bars: trial 75% drawn = `6 / 8` printed, HP 82% = 49/60, rank 47% = the fixture's `progressPct`, nemesis accuracy 33%, guardian progress 30%. Found and fixed: the trial counter `6 / 8` and the coach-mark "1 of 5" reordered in Arabic; both are now wrapped in `<bdi dir="ltr">`. `arena-card-front` and `arena-card-back` also got `dir="auto"`. Read by eye: `duel-en-1280-light`, `duel-ar-360-dark`, `setup-ar-1280-dark`, `setup-ar-360-dark`.                               |
| `/weakness` (pairs, forecast, leeches)                                          | rendered | No raw key, no sideways scroll at 360 or 1280, light and dark. Bars agree with the printed figures on forecast (91/74/38 and the rest). Found and fixed: mixed-direction card text (`dir="auto"` on the card previews, the contrast prompt, the deck name, the original front and back, and the candidate front and back). `WeaknessHistoryPanel` is translated and reads correctly. Read by eye: `forecast-en-360-dark`, `pairs-ar-1280-light`, `leeches-en-360-light`.                                                                                   |

## Not rendered

- `/capture/share` with a held capture card (`border-rose-400/40`) and with a scan result. Both need a
  click path the harness does not drive, so the rose-for-red change is not visually confirmed. No
  verdict is claimed for them.
- The leech "Proposed atomic replacements" grid renders blank in the full-page shot, most likely the
  `useGsapReveal` scroll reveal not firing in a clipped full-page capture. Unverified: not read as a
  page defect, and not proven to be a harness artifact either.
- Contrast numbers were not measured; the light and dark shots were read by eye only.

## Arabic gaps (found, not fixed)

These pages are not in the i18n lane work of this slice, so they paint English chrome on an Arabic page.

- `/weakness` is almost entirely English: the page title ("Weakness Radar v2") and the card headings
  come from the page itself. Only `WeaknessHistoryPanel` is keyed.
- `/arena-3d`'s page chrome is keyed, but three sub-panels are not: `ArenaProgressPanel` ("Practice
  rank", "A personal practice ladder from correct answers. Not a competitive ranking", "Export JSON",
  "Export CSV"), `NemesisPanel` ("Nemesis cards", "Drill my nemeses", "Show history", "score 0.81 ·
  avg 7.4s", "missed 4 of 6 · 2 confident misses · 3 misses in a row at worst") and
  `ArenaCoachMarks` ("1 of 5", "Next", "Skip", "How the arena works", the coach sentence, "About 1 min
  at your pace over 5 runs. Fewer cards may be dealt when fewer are due.").
- The duel's guardian bar tracks guardian HP lost rather than rounds, so it diverges from the round
  counter after a miss. By design, noted rather than changed.
