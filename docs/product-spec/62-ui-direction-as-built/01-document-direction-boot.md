# 62.1 Document direction: pre-paint boot, live apply and the reload gate (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b` (the merge of PR #317, the tip when this was written). Template: `../00-entry-template.md`. The contract entries are I18N-002 and LAN-002 in `../13-settings-i18n/09-language-direction-detailed.md` and `../13-settings-i18n/01-settings-rtl-arabic-calendars.md`, with SET-001 and SET-006 in `../13-settings-i18n/05-settings-registry-detailed.md`. None of those files is edited here. They still describe a server-rendered `dir`, and `05-settings-registry-detailed.md` still says there is no typed settings registry; both statements are stale at this commit, so the entries below record what ships and say where they disagree. Nothing here was run; the three test files named below were read for coverage only.

### DRA-101 One rule for `<html lang>` and `<html dir>`, applied before first paint

- **Parent / sub-features:** DRA (document direction as built). Children: DRA-102, DRA-103. Contract: I18N-002, LAN-002.
- **What it does:** `resolveDocumentLocale` turns the stored interface locale and the stored direction override into the document's `lang` and `dir`. The same rule is also emitted as a plain ES5 string (`LOCALE_INIT_SCRIPT`) that the root layout puts in `<head>`, so a stored Arabic locale or a stored override is applied before the first paint instead of after hydration.
- **Rules and edge cases:**
  1. Any locale other than exactly `ar` becomes `lang="en"`; only `ar` becomes `lang="ar"` and the automatic direction `rtl`. `RTL_LOCALES` is the one-element list `['ar']`.
  2. The override wins when it is exactly `ltr` or `rtl`. Every other value, including `null`, `auto` and junk, falls back to the direction of the locale.
  3. The server HTML is `<html lang="en">` with no `dir` attribute at all (`app/layout.tsx` line 63), so the document direction in server HTML is whatever the browser defaults to, which is LTR. Direction is never rendered by the server.
  4. The inline script reads the two localStorage keys with `JSON.parse`, the same encoding `settings-store` writes, then sets `lang`, `dir` and `data-lh-boot-dir` on `<html>`. It reads localStorage only, never a cookie, so the web build and the static Tauri export share one path.
  5. The script is wrapped in `try/catch` and fails silent, so corrupt storage or a storage API that throws leaves the server direction in place rather than breaking the head.
  6. The script does not validate against the settings registry. A value the registry would reject is handled by this local rule instead of being reset to the registry default.
  7. `data-lh-boot-dir` records the direction that was applied at load. DRA-102 uses it to tell "direction applied at load" from "direction wanted now".
  8. `apps/web/tests/locale-init.test.ts` runs the script text against the function for six locale and override pairs (`null/null`, `en/auto`, `ar/auto`, `ar/ltr`, `en/rtl`, `ar/null`) and asserts `lang`, `dir` and `data-lh-boot-dir` all match, plus one corrupt-storage case.
  9. Divergence: `directionFor('ar-EG')` in `packages/core/src/i18n/index.ts` line 48 folds to the base language and returns `rtl`, while this rule maps `ar-EG` to `lang="en"`, `dir="ltr"`. The locale setting only offers `en` and `ar`, so the two rules agree on every value the UI can store and disagree on anything else written to the key.
- **Data:** two localStorage keys. `language.locale` is an enum of `en` and `ar`, account scope, apply live. `language.direction-override` is an enum of `auto`, `ltr` and `rtl`, device scope, apply reload, `requiresReload: true`. No table.
- **API and events:** none. The only input is localStorage; the only output is the three attributes on `<html>`.
- **UI:** no visible control. The effect is the direction of every surface in the app.
- **Repo placement:** `apps/web/src/lib/locale-init.ts` (34 lines; rule lines 16 to 24, script line 27, boot reader lines 30 to 34); `apps/web/app/layout.tsx` line 63 (`lang="en"`, no `dir`) and line 70 (the script tag); test `apps/web/tests/locale-init.test.ts` (54 lines).
- **Dependencies:** none at runtime, the module imports nothing; the settings store encoding and the registry definitions of the two keys.
- **Acceptance:**
  - [ ] A stored `ar` locale paints RTL with no flash of LTR on a repeat visit.
  - [ ] A stored `rtl` override paints RTL even with an English locale.
  - [ ] A corrupt stored value leaves the page on the server direction and throws nothing.
  - [ ] The script and the function return the same three values for every pair in the test list.
  - [ ] Target: one rule, shared with `directionFor`, so a regional tag such as `ar-EG` cannot mean `rtl` to core and `ltr` to the document.
- **Test plan:** the six pairs and the corrupt case ship. Add a case for `ar-EG` (it documents rule 9), a case where `localStorage.getItem` throws, and a DOM test that `data-lh-boot-dir` survives hydration.
- **Sources:** the files above (read).
- **Baseline:** [x] ships at `ada9df66`. [ ] I18N-002 says the server renders `dir` from the resolved locale and there is no client-side flip after load; the code does the opposite, so the entry is a divergence, not a restatement.
- **Arabic and RTL:** this is the entry point for every other RTL behavior in the app. Arabic sets `dir="rtl"` on `<html>`, and the override is the escape hatch for a learner who wants LTR chrome around Arabic content or the reverse.

### DRA-102 Live locale application and the reload gate

- **Parent / sub-features:** DRA-101. Children: none. Contract: SET-006, LAN-002.
- **What it does:** `LocaleBootstrap` mounts once in the root layout, applies the same rule after mount, and re-applies on every `lh-settings-changed` event. It always writes `lang`. It writes `dir` only when the change is not a direction override waiting for a reload.
- **Rules and edge cases:**
  1. `lang` is written on every event even while `dir` is held, so switching en to ar changes the document language and the catalog while the layout keeps the boot direction when an override is set.
  2. The gate is `overrideChanged = booted !== null && override !== 'auto' && booted !== dir`. When it is true, `dir` is not written and DRA-103 asks for a reload.
  3. The gate compares the wanted direction, not the override value, so an override change that keeps the same direction applies live. Selecting `rtl` under an Arabic locale changes nothing and shows no prompt.
  4. Selecting `auto` always applies live when the automatic direction differs from the boot direction, because `override === 'auto'` short-circuits the gate. The file header says direction "stays at the value applied at load" while an override is set; that holds for `ltr` and `rtl` but not for the return to `auto`, which can flip the layout immediately.
  5. When `bootDirection()` returns `null` (script blocked, or a render without the head script) the gate is off and every change applies live, which is the pre-#317 behavior.
  6. One listener is added in a mount effect and removed on unmount. There is exactly one instance, mounted at `app/layout.tsx` line 74.
  7. The component never writes `data-lh-boot-dir`, so the boot value is fixed for the life of the document and only a reload can change it.
  8. The flip is visual only. There is no live region, no focus handling and no announcement, so a screen-reader user is not told that the layout mirrored.
- **Data:** reads the two keys of DRA-101 through `readStoredSetting`, which validates through the registry on every read.
- **API and events:** listens to the window event `lh-settings-changed`; writes no events.
- **UI:** none, it renders `null`.
- **Repo placement:** `apps/web/src/components/LocaleBootstrap.tsx` (40 lines; `applyDocumentLocale` lines 22 to 31, effect lines 34 to 38).
- **Dependencies:** DRA-101; `apps/web/src/lib/settings-store.ts` (`SETTINGS_CHANGED_EVENT` line 26, `readStoredSetting` lines 29 to 43).
- **Acceptance:**
  - [ ] A locale change applies `lang` and the translated catalog without a reload.
  - [ ] Changing the override from auto to rtl under an English locale does not flip the layout and shows the prompt.
  - [ ] Returning the override to auto under an English locale flips the layout live (rule 4, recorded as built).
  - [ ] Target: the header comment and the gate agree on the `auto` case, whichever way the product decides.
- **Test plan:** no component test today; `settings-reload-prompt.test.ts` covers the registry flag and the pure rule only. Add a component test with a stubbed `document.documentElement` for the three cases in rules 2 to 4, and one for `bootDirection()` returning `null`.
- **Sources:** the files above (read).
- **Baseline:** [x] ships at `ada9df66`.
- **Arabic and RTL:** a learner can end up with `lang="ar"` and `dir="ltr"` until reload (rule 1). That is the intended middle state of the reload gate and it is the state the prompt is asking them to leave.

### DRA-103 The reload prompt and the row that sets the override

- **Parent / sub-features:** DRA-101, DRA-102. Children: none. Contract: SET-006.
- **What it does:** when the wanted direction differs from the direction applied at load, the Language and region section shows a `role="status"` strip with a sentence and a Reload button. The control that causes it is the Layout direction select, one of four registry enum rows on the section.
- **Rules and edge cases:**
  1. The badge returns `null` unless `bootDirection()` is non-null and differs from `resolveDocumentLocale(locale, override).dir`, so it never appears on a page whose script ran and whose direction already matches.
  2. The region is inserted already populated. Whether a screen reader announces it depends on how the assistive technology treats a status region that appears with its text, and the code does not defer the text to a later frame or move focus.
  3. The button is `type="button"` and calls `window.location.reload()`. It has no `aria-label`, so its name is the catalog string, `Reload` in English and `إعادة التحميل` in Arabic.
  4. Both strings exist in both catalogs (`packages/core/src/i18n/catalogs/en.ts` lines 963 to 964, `ar.ts` lines 939 to 940). `settings-reload-prompt.test.ts` asserts `t(k) !== k` for both locales.
  5. `useStoredSetting` renders the registry default on the server and on the first client paint, so the strip is absent from server HTML and appears after mount. That keeps the two renders equal and avoids a hydration mismatch.
  6. The Layout direction row is a native `<select>` with a `<label htmlFor>`; the description text under it is a plain `div` with no `aria-describedby`, so the sentence "Auto follows the language; override needs a reload" is not read with the control. The same fact is repeated by the strip after the change.
  7. The row writes through `writeStoredSetting`, which validates through the registry and dispatches `lh-settings-changed`. The registry entry is `apply: 'reload'`, `requiresReload: true`, device scope, and a test asserts both flags.
  8. Nothing in the UI reads `requiresReload`. The badge compares the wanted direction with the boot direction instead, and only a test asserts the flag, so a second reload-gated setting would get no prompt from this component.
  9. The section has no reset-to-default control, so returning to `auto` means selecting Auto (SET-005 is still unimplemented).
- **Data:** `language.direction-override`, and the two catalog keys above.
- **API and events:** reads through `useStoredSetting`; writes the setting through `writeStoredSetting`, which emits `lh-settings-changed`.
- **UI:** a bordered strip with `role="status"`, the pending sentence and a Reload button, placed directly under the four enum rows and above the format preview.
- **Repo placement:** `apps/web/src/components/settings/ReloadPendingBadge.tsx` (30 lines; `role="status"` line 21, button line 25); `apps/web/app/settings/sections/LanguageSection.tsx` (direction row lines 111 to 120, badge line 122, preview lines 124 to 129); registry `packages/core/src/settings/registry.ts` lines 522 to 534.
- **Dependencies:** DRA-101; SET-001 registry (`SETTINGS_REGISTRY`); `createTranslator`.
- **Acceptance:**
  - [ ] After selecting RTL under an English locale the strip appears with the reload sentence and a working button.
  - [ ] After selecting the direction the page already has, no strip appears.
  - [ ] Both strings resolve in en and ar.
  - [ ] Target: the description that names the reload requirement is programmatically associated with the select.
- **Test plan:** the string and flag test ships. Add a component test that mounts the section with a stubbed boot value and asserts the strip appears only for a real change, plus a test that the strip's text is in the accessibility tree before the button.
- **Sources:** the files above (read).
- **Baseline:** [x] ships at `ada9df66`.
- **Arabic and RTL:** the strip lives inside the settings page and follows the current document direction, so before the reload it reads in the old direction while asking for the new one. That is the one surface where the two directions are deliberately out of step.
