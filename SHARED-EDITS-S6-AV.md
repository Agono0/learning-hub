# SHARED-EDITS-S6-AV

Everything in this slice that touches a file another lane may also be editing. Nothing here is a lane
registry, a lane loader, a baseline or the wiring backlog; those were left alone.

## 1. `packages/core/src/i18n/catalogs/lanes/l2-pages-collab.ts` and `.ar.ts`

Four message keys were missing from the shared catalog while `ThreadPanel` was already asking for
them, so the comment filter bar rendered the raw keys `threads.filter.open` and friends to readers in
both locales. Added, next to the existing `threads.filter.label`:

| key | en | ar |
| --- | --- | --- |
| `threads.filter.open` | Open | مفتوحة |
| `threads.filter.resolved` | Resolved | محلولة |
| `threads.filter.mine` | Mine | تعليقاتي |
| `threads.filter.mentions` | Mentions | الإشارات إليّ |

**Integrator:** this is the only edit outside `render-preview/s6ao` and the two components below. If
another lane also appends to `l2-pages-collab.ts`, take both hunks; they are additive and adjacent to
`threads.filter.label`. `check:i18n` parity holds because both locales got the same four keys.

## 2. Component fixes (own files, no shared surface)

- `apps/web/src/components/pages/PathFinderPanel.tsx` - the two page pickers overflowed a 360px
  viewport by 29px, because the `<select>` took its width from its longest option and the label
  could not shrink. Labels get `min-w-0`, selects get `w-full min-w-0`. No markup or behaviour
  change.
- `apps/web/src/components/pages/PageSurgeryPanel.tsx` - the "Merge or split this page" and its
  close button were 16px tall, under the project's 44px touch floor. They now carry
  `inline-flex min-h-11 items-center` and look the same.

## 3. Not changed, but found

- **First paint of the page's editor chrome can be English on an Arabic page.** `useStoredSetting`
  returns the registry default and hydrates in an effect, so `uiLocale` is undefined for the first
  render and `PageWorkspace` passes `uiLocale ?? 'en'` down to `BlockEditor` and its layout controls.
  Two shots from the same run disagreed: `edit-1280-light-ar` showed `PAGE WIDTH / FONT / My
  default` in Latin, `edit-1280-dark-ar` showed `عرض الصفحة / الخط / افتراضي`. The fix belongs in the
  settings store (read the stored value in the state initializer on the client, keep the default on
  the server) or in the `?? 'en'` fallbacks, and it is a hydration-sensitive change, so it was left
  for the owner of that store rather than made inside a render-preview slice.
