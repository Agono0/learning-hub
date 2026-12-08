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
