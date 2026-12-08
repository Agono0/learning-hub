# Lane catalogs

One file per lane, `name.ts` for English and `name.ar.ts` for Arabic, both keyed by the same strings.
English is the source: the Arabic file carries a value for every key.

## Emphasis inside a translated string

A translated value cannot carry a marked span. `{term}` interpolates text into a sentence, and
whatever styling the term had is lost: `A <strong>stock</strong> is an accumulation` becomes
`A {term} is an accumulation` with the bold gone. That is the right trade when the alternative is
leaving the sentence in English, and it has now been made twice for the same reason - the retention
planner's recommendation and the system-dynamics definitions.

What it is not is a licence to drop emphasis quietly. When a sentence loses bold, say so in the PR
body and name the renderer that would fix it: one that splits a translated value on a marker and
renders the marked part as an element. Two cases are a pattern, not two decisions. The third time a
lane needs a marked span inside a sentence, that renderer is the work, not another `{term}`.

## A key that takes a count

If a value interpolates a number that counts something, it takes a plural block, not a bare
interpolation. English needs `one` and `other`; Arabic needs all six categories, because Arabic has
them and a two-form block reads wrong at 3, 11 and 100.

```ts
// en
'l9.example.cards': '{count, plural, one {# card} other {# cards}}',

// ar
'l9.example.cards':
  '{count, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}}',
```

`scripts/check-plural-forms.mjs` fails a count-bearing value with no plural block. It keys on the
shape - a number argument beside a plural noun, in either language - so a key that names its argument
`n`, `count`, `num` or `total` will be caught whichever word you chose.

A number that is not a count (a year, an id, a duration in a fixed unit, a date part) is allowlisted
in `scripts/plural-allowlist.json` with its reason in the same sentence as the key.

## Translating a route

A route is done when its file has been read, not when its count reaches zero. The coverage
scanner counts JSX text and nothing else, so the number it prints for a file is a floor. Three
shapes it cannot see, and each one is how an Arabic screen ends up half English:

- a ternary branch - `viewMode === 'studio' ? 'Self-explanation…' : 'Explain a concept…'`
- an array of objects holding labels - `{ val: 1, label: 'Clueless' }`
- a template literal - `` `Teaching: ${concept}` ``

Read the page, translate every string in it, and use the number only to confirm the file is at 0.

Five places, and the fifth is generated:

1. **The lane.** `packages/core/src/i18n/catalogs/lanes/<lane>.ts` and `<lane>.ar.ts`, the same keys
   in both. The Arabic reads in the register of the surrounding lane; a count goes through an ICU
   plural block; a numeral is not baked into a sentence, it is rendered beside the label.
2. **The translator hook.** `const { t } = useAppTranslator()` in the page, `t('lane.key')` at every
   copy site.
3. **Both locales in the lane file.** Never in a generated file: `gen-surface-catalogs` overwrites
   the subsets, and `gen-lane-catalogs` overwrites the registries.
4. **Registration.** The tag, sorted, in `apps/web/app/shell-lanes.ts`, and the import plus map entry
   in `apps/web/app/shell-lane-catalogs.ts`. A directory that grows its own `<dir>-lanes.ts` instead
   needs a `<dir>-lane-catalogs.ts` beside it; `apps/web/tests/surface-lane-manifests.test.ts` fails
   a manifest lane that catalogs file never imports.
5. **The generated subset.** `node scripts/gen-lane-catalogs.mjs && node scripts/gen-surface-catalogs.mjs`
   writes `apps/web/src/ui/lane-catalogs/subsets/app--<lane>.ts` and the registry entries for the new
   lane.

The check that proves each step happened:

| step | check                                                                                                                                                    |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1-3  | `npm run check:i18n-coverage` (the file is at 0), `check:arabic` (the Arabic twin exists and is Arabic), `check:plural` (a count has all six categories) |
| 2    | `npm run check:surface-lanes` - a `t('key')` on the page whose lane the manifest does not name fails here                                                |
| 4    | `npm run check:surface-lane-manifests`, `check:lane-registrations`                                                                                       |
| 5    | `npm run check:surface-catalogs`, `check:surface-subsets` - a subset that does not match its lane fails here                                             |

A component that translates through its own `COPY[locale]` map rather than a lane is a known shape,
not a lane, and it is not a gap in this recipe. The changelog screen was that shape until lane
`changelog-feedback` took its 61 keys; the files that still hold one are the ones
`/diagnostics/translations` lists as unchecked copy, and migrating one is steps 1-5 with a rename at
every call site.

## Reserved lanes

These lane modules are named by no surface manifest, no `*-lane-catalogs.ts` and no generated
subset, and none of their keys is painted anywhere in `apps/web`. They are listed here so the next
reader knows they are known rather than wondering whether an audit missed them.

They are reserved, not dead: unwired code gets wired and shipped here, and 546 keys across these
modules is not something to delete because a count came back zero. Removing one is a decision that
belongs to the owner, not a tidy-up.

| lane | keys |
| --- | --- |
| `a16-cognitive` | 1 |
| `a16-extension-screens` | 93 |
| `a16-keyfirst` | 31 |
| `a16-maint` | 23 |
| `a16-offline-stale` | 4 |
| `a16-offline-use` | 35 |
| `a16-site-access` | 44 |
| `a16-time-limits` | 2 |
| `a18-footnotes` | 11 |
| `a18-fragments` | 16 |
| `a18-outline` | 1 |
| `a18-quotes` | 1 |
| `a4-graph-edges` | 4 |
| `a4-knowledge-links` | 1 |
| `a4-passage-links` | 5 |
| `api-scopes` | 20 |
| `ar` | 0 |
| `ar-lanes` | 0 |
| `backup-legacy-scan` | 18 |
| `backup-safety` | 22 |
| `cap-i18n-core` | 5 |
| `editor-mixed-S6-V` | 5 |
| `en-lanes` | 0 |
| `index` | 0 |
| `l11b-unsubscribe` | 16 |
| `l26-timezone` | 7 |
| `l4c-search-copy` | 7 |
| `l6y-shelf` | 4 |
| `l7a-prompts` | 4 |
| `l7b-sessions` | 3 |
| `l7c-chunks-notices` | 9 |
| `l7f-observed` | 3 |
| `pages-aliases` | 28 |
| `quality-checks` | 29 |
| `s4-studio-labels` | 38 |
| `settings-pause-precheck` | 3 |
| `skill-graph` | 53 |

Measured at `59ce61440` by reading the lane modules, the manifests, the catalogs files and the
subsets as text: a lane whose keys are exactly quoted nowhere in `apps/web` is in this table. The
one key of these lanes that appears outside them at all is `a16-site-access`'s
`capture.a11y.access.privateSyncRefused`, and only in `apps/web/tests/capture-private-context-api.test.ts`.
