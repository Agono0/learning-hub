# Arabic plural sweep: handoff

Where the sweep stands, how to continue it, and what is not part of it. Written at the end of the first run (four lanes done). Read this before touching `scripts/plural-baseline.json`.

## 1. Method

The work list is `scripts/plural-baseline.json`: every Arabic message with a numeric placeholder that the ratchet judges to read as one fixed form. Lane Arabic lives in `packages/core/src/i18n/catalogs/lanes/<lane>.ar.ts`, one entry per line as `'key': 'value',`. Work one lane at a time, in batches small enough to review (20 to 50 keys).

**Is it a count?** Read the Arabic and the English together. It is a count when a noun follows the number and must agree with it: "{n} دروس", "{count} رسائل محتجزة", "تمت أرشفة {n} لقطات". Then choose the form set. Do not paste six cases on everything. Use zero / one / two / few / many / other, with the noun and any adjective or verb agreeing in each. Where English was a bare count or an adjective ("{n} selected", "{count} added"), infer the noun and flag it in the batch report as a judgment call.

**Is it not a count?** Leave the string alone and allowlist it in `scripts/plural-allowlist.json` with a reason, when no noun agrees with the number, so no category could change the wording:

- fractions and ranges: "{done} of {total}", "Pages {first} to {n}"
- percentages and scores: "{n}%", "{total} against a goal of {goal}"
- index labels: "Colour {n}"
- a count that follows a colon after a label: "Highlights kept: {count}."
- a count in parentheses after a heading
- bare tallies after verbs, with no noun

In the first run the share left alone was 1 of 31 (capture), 8 of 48 (l9), 2 of 21 (l7) and 18 of 44 (l6). That is the honest shape: a sweep result is "N rewritten, M left alone and why", never "N defects".

**Checking a rewrite.** Every new string must render cleanly at 0, 1, 2, 3, 10, 11 and 100 through `formatMessage` in `packages/core/src/i18n/plural.ts`. No `{`, `}` or `#` may be left over, nothing empty, and nested placeholders such as `{name}` or `{until}` must resolve. Read the output at 1, 2, 3, 11 and 100 as a reader would: the noun at 2 should be a dual, at 3 to 10 a plural, at 11 to 99 an accusative singular, at 100 a genitive singular. `packages/core/tests/plural-sweep-ar.test.ts` runs the generic check for every swept key. Add each batch's keys to its `SWEPT` list, plus a few exact-text assertions at 1, 2, 11 and 100.

**Which variable the ratchet accepts as the selector.** Only these argument names are counted: `count`, `n`, `total`, `num` (`COUNT_ARGS` in `scripts/plural-rules.mjs`). A message is clean only when that variable itself carries the plural block. A block on any other variable does not satisfy it. Duration arguments (`minutes`, `days`, `hours`) are not counted at all (see section 4).

**Per batch:**

1. Edit the lane `.ar.ts` entries.
2. Remove the handled ids from `scripts/plural-baseline.json` by hand. Add the left-alone ids to `scripts/plural-allowlist.json` with a reason.
3. Run `npx tsx scripts/check-plural-forms.mjs` (never with `--update`; see section 6).
4. Run `cd packages/core && npx vitest run tests/plural-sweep-ar.test.ts tests/i18n-catalog-plural-forms.test.ts tests/i18n-plural-numerals.test.ts`.
5. Run `npx tsx scripts/check-i18n-parity.mjs`, `npm run check:arabic` and `node --test scripts/i18n-placeholders.test.mjs`.
6. Render a few strings in Arabic at 360 and compare old with new. If the render is a harness page on the real `formatMessage` and the real strings, say so; it is not a real-screen render.
7. Commit one lane (or one lane group) per commit. Do not change English.

## 2. The two traps

**The `other` category at 100 and above.** In Arabic, `many` is 11 to 99 and `other` is 100, 101 and so on. Numerals from 11 to 99 take the noun in the accusative singular with tanwin ("11 درسًا"). From 100 up the noun is the genitive singular without it ("100 درس"). Giving `other` the same text as `many` renders "100 درسًا", which is wrong. This slipped into the l9 batch and was caught only by reading every string at 100. Write `other` explicitly. Drop the tanwin from the counted noun and from any adjective that agrees with it, and leave other tanwin in the sentence alone ("ويبقى السجل مقروءًا ٣٠ يومًا" keeps its own).

**Selecting on a second variable.** If a message has two numbers, such as `{count}` of `{limit}`, or `{n}` of `{issued}`, and the plural block is on the second one, the ratchet still reports the first as a fixed form. The counted noun must be the one the selector variable governs. Restructure the sentence: `N مكانًا مشغولة من {limit}`, not `{count} من N مكانًا`.

**One sentence, several numbers: a block per number.** When a sentence carries several real counts, give each its own plural block and join them; never one block plus a bare numeral beside it. The shape is `{count, plural, ...} ({hidden, plural, ...})`, and `a16-capture-storage.ar.ts` is the reference. The English is often the tell, because it already branches on both ("{count} routes in the manifest, {matcher} plural routes"). Do not let a reviewer simplify two blocks back into one block and a numeral: the numeral is then frozen in a single Arabic form, which is the exact defect this sweep removes, and the ratchet cannot see it because it only checks `count`.

## 3. Lanes left, in the order to do them

Baseline is 598 ids, by key prefix (these are baseline counts after the ratchet fix; earlier counts quoted in chat predate it):

- `exam` 20, `diagnostics` 19, `arena` 18, `marketplace` 12, `cards` 11, `history` 14, `capture` 14
- `s4n` 33, `s4q` 23, `s54` 22, `s57` 16, `s4` 12 (surface-numbered lanes; find their lane file with `grep -l "'<key>'" packages/core/src/i18n/catalogs/lanes/*.ar.ts`)
- `l7` 18 (all in `l7-review-flow`; see section 5, do not do these yet)
- `collab` 10, `l11b` 10, `planner` 10, `l6b` 9
- `designer` 8, `designerPanels` 8, `focus` 8, `studios` 8, `template` 8, `vault` 8
- the rest are single digits each: `billing`, `dash`, `database`, `settings`, `metrics`, `privatevault`, `rooms`, and so on

Suggested order: `exam`, `diagnostics`, `arena`, `marketplace`, `cards`, `history`, then the surface-numbered lanes and the single-digit tail. To see what is left: `python3 -c "import json,collections;b=json.load(open('scripts/plural-baseline.json'));print(collections.Counter(k.split('.')[0] for k in b).most_common())"`.

Done so far: capture lanes (30 rewritten, 1 allowlisted), l9 (40 / 8), l7 forms and site-nav (19 / 2), l6 (26 / 18).

## 4. Not this sweep's work

- **Digit shaping.** Digits are inconsistent across the app: Latin on some screens (skill graph, review-ahead, reminders catch-up, aliases) and Arabic-Indic on others (translations report, diagnostics quality, the platform update panel). Some of this is pinned by tests. It is one product decision for the whole app. Do not change digits while fixing plurals, even where a string mixes them.
- **Duration-argument keys.** About 212 messages count `minutes`, `days`, `hours` and similar. The ratchet ignores them by design (`COUNT_ARGS` above), so they are not in the baseline and the ratchet cannot protect them. They are real defects ("{minutes} دقيقة" is wrong at 2 and at 3 to 10). The durations branch rewrote 146 and allowlisted 66 with a reason each; `DURATION_SWEPT` in `packages/core/tests/plural-sweep-ar.test.ts` pins the rewritten ones at every category. Widening `COUNT_ARGS` to cover them is still its own change with its own review; do not widen it inside a lane commit.

  Duration rules, learned on that branch:

  - A span takes the same six categories as a count, and the dual takes the **accusative/genitive** form (`بعد يومين`, `يعمل ساعتين`, `احذف دقيقتين`) where the span is an adverbial or an object, and the **nominative** (`يتبقى دقيقتان`, `الوقت المستغرق: دقيقتان`) where it is a subject or a label. Read the sentence, not the argument name.
  - `zero` renders as the singular with the digit (`0 دقيقة`), which is what CLDR does for a unit. Do not write "لا دقائق" inside a span.
  - The unit word belongs inside the block. Never leave the old unit after it (`{block}ًا`), which is what a pattern that tries `يوم` before `يومًا` produces.

## 5. The decision that is the owner's

The Arabic in `l7-review-flow` is Egyptian dialect, for example "اتلقى {count} كارت", "علشان", "بتخلط", "كروت". The rest of the catalog is modern standard Arabic ("بطاقة"). The lane has about 26 such strings, 18 of them in the baseline. A correct plural in dialect needs the dialect's own number rules: "٣ كروت" up to ten and the singular after, which is not the standard six-category scheme. Whether this lane stays dialect or becomes standard Arabic is a product and register decision. Make no plural change in that lane until it is made. If it becomes standard Arabic, rewrite the strings first and sweep them afterwards.

## 6. The ratchet fix and the baseline arithmetic

`CATALOGS.ar` is `{}` until a locale registers itself, because the app loads Arabic on demand. `scripts/check-plural-forms.mjs` used to read it directly, saw no messages, and reported "0 keys, 493 baseline entries no longer found" while exiting ok. It now reads the whole Arabic catalog from `catalogs/ar.ts`, the way `check-i18n-parity.mjs` does. It also exits 1 when a baseline entry names a key that is in no Arabic catalog, so a blind run cannot pass again. Proof: with old strings put back it exits 1 and names the keys; with the fixed strings it passes.

Never run `check-plural-forms.mjs --update`. It rewrites the baseline from the current findings and would silently bless every regression. Edit the JSON by hand.

Baseline arithmetic:

- 524 ids before the ratchet fix (recorded while the check was blind).
- minus 31 for the capture lanes in batch 1 (30 rewritten, 1 allowlisted) = 493.
- plus 218 count messages the real catalog showed and the old baseline never listed = 711.
- minus 48 for l9 (40 rewritten, 8 allowlisted) = 663.
- minus 21 for l7 forms and site-nav (19 rewritten, 2 allowlisted) = 642.
- minus 44 for l6 (26 rewritten, 18 allowlisted) = 598.

What makes 598 go back up: a new Arabic message with a count-style placeholder that reads as one fixed form fails the check as "not in the baseline"; it must be written with a plural block, or allowlisted with a reason. It must not be added to the baseline. Adding to the baseline is only for known pre-existing messages the ratchet newly sees, for example after widening `COUNT_ARGS`, and that is a decision, not a convenience. The allowlist grows too (37 entries at the end of this run), but each entry carries its reason.

The same pattern showed up three times in one night: a guard that passed because it checked nothing (an unparseable release workflow that ran zero jobs, a double-full-stop walk that skipped the catalogs it was meant to scan, and this ratchet). When you change a check, prove it fails on a known-bad input before trusting that it passes.
