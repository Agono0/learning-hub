# Lane catalogs

One file per lane, `name.ts` for English and `name.ar.ts` for Arabic, both keyed by the same strings.
English is the source: the Arabic file carries a value for every key.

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
