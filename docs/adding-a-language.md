# Adding a language

Learning HUB reads the list of interface languages from one place, the locale manifest
(`packages/core/src/i18n/locales.ts`). The picker, text direction, the device-language match, the
catalog loaders and the pre-paint script all follow it.

## Add one

```
npm run new-locale -- fr French Français ltr
```

Arguments: the code (2 or 3 lowercase letters, a base language: `fr`, not `fr-CA`), the English
name, the name in its own script, and `ltr` or `rtl`.

It creates `packages/core/src/i18n/catalogs/fr.ts`, an empty catalog, and adds one line at each
`new-locale:` anchor in the manifest, the registry's loader table, the server registration and the
two test setups. Nothing is translated and the app does not break: every key shows English until
it is translated.

## Translate

Add `'some.key': 'translated text',` lines to the catalog. The keys are the English catalog's keys
(`packages/core/src/i18n/catalogs/en.ts` and `lanes/*.ts`).

```
npm run check:i18n-coverage                 # how much each language has
npm run check:i18n-coverage -- --missing fr  # what fr is missing, with the English text
```

- **A key you leave out shows English.** That is the way to ship a language a screen at a time.
- **Never write `''`.** An empty value renders as blank text, not as English. The check rejects it.
- **Keep the placeholders.** `{name}` and plural blocks must take the same arguments as the
  English text. The check compares them. Plural blocks need an `other` case; a language with more
  plural categories (Arabic has six) can add them, and `Intl.PluralRules` picks at run time.
- The coverage line says how many keys fall back to English. There is no "TODO" marker in the file
  because a marker can outlive the work or vanish while it is half done; the count is read from
  the file every time.

A new language starts `partial` in the manifest. Change it to `complete` only when it has every
key: from then on the check fails if a new English key is not translated.

## What the app does with it

- **Device language.** A person who never chose a language gets the one their device asks for
  (`navigator.languages`) when it is shipped, otherwise English. The choice is not stored, so a
  later explicit choice, or a different device, wins. A stored choice always beats the device.
- **Picker.** Settings > Language lists every manifest language. English and Arabic keep their
  translated labels; a new one is named in its own script.
- **Direction.** `ltr` or `rtl` from the manifest, with the existing direction override on top.
- **First paint.** `<html lang dir>` is set before paint by a script generated from the manifest
  (`buildLocaleInitScript` in `apps/web/src/lib/locale-init.ts`). `tests/locale-init.test.ts` runs
  that script against `resolveDocumentLocale` for every manifest code and for a made-up manifest
  with a new language, so a hand-written list in the script fails the test.

## What this does not cover

- Strings written inline in components as `locale === 'ar' ? '...' : '...'` stay English for a new
  language. They are not in the catalogs. Moving them in is separate work, and the per-key coverage
  number does not count them.
- Region-specific catalogs (`fr-CA` apart from `fr`) are not supported: the code is a base language.
- Number and date formatting uses `Intl` with the locale, so it follows the language.
  Calendar and numeral choices in Settings are unchanged.
- The render previews (`apps/web/render-preview/*`) register catalogs by hand and are not
  scaffolded.
