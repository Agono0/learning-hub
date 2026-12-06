# Remaining work in the product spec

This document is the queue behind the status marks. **Every unfinished page appears here exactly once, and every page carrying a `**Status:** reachable` line is exactly a page the census could trace through the import graph: a page is marked or queued, never both and never neither.** A mark records what a script established at `925a9e955` - the module a page names exists, the import graph reaches it, and a test that names it imports it - and it does not claim the page was driven, seen working, or checked by a person. What is left is below, grouped by the spec's own sections. The census that produced both is part of this change, `scripts/spec-status-census.mjs`, and the reproduce section at the end says how to re-run it, so the numbers below can be checked rather than taken on trust.

## The state, in numbers

**1,425 of the 3,229 checkable pages are unfinished, 44.1%. 1,804 are reachable, 55.9%. The other 2,593 promise nothing checkable either way.**

`docs/product-spec` holds 6,139 markdown pages at `925a9e955`. 317 of them promise nothing to build and are not classified: 234 under `research/`, 74 across the fifteen `*-as-built` directories, and 9 root planning files. That leaves a promise corpus of **5,822 pages**.

| class       | pages | share | meaning                                                                                                                                           |
| ----------- | ----- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| reachable   | 1,804 | 31.0% | the page names a module that exists, the import graph reaches it, and a test whose own name names it imports it. Not driven, not observed working |
| unproven    | 1,033 | 17.7% | module exists and is reachable; the only test that touches it does not name it                                                                    |
| unwired     | 15    | 0.3%  | the module exists and nothing in the tree reaches it                                                                                              |
| absent      | 377   | 6.5%  | every implementation path the page names is missing                                                                                               |
| unspecified | 2,593 | 44.5% | the page names nothing checkable, and these are **not** counted as unfinished                                                                     |

Two denominators, because they answer different questions.

- **Of the 3,229 checkable pages** - the ones that name a module, a test or both - **1,804 are reachable (55.9%) and 1,425 are unfinished (44.1%)**: 1,033 unproven, 15 unwired, 377 absent. This is the honest answer to "how much of the promised work is unfinished", because every page in it can be checked.
- **Of all 5,822 promise pages**, 1,804 are reachable (31.0%), 1,425 are unfinished (24.5%), and the remaining 2,593 (44.5%) specify nothing that can be checked either way.

The bar is strict on purpose. If the test condition were relaxed to "some test imports the module, whatever the test is called", reachable becomes 2,476 and unfinished on the checkable set becomes 753. This document uses the strict bar, because the point of the mark is that nobody has to re-derive what the import graph already shows - and nobody should read it as more than that.

## The register

One issue per route is the rule, and it is not being met everywhere. Across the 277 open page-audit issues counted at 06:50 EET on 5 December 2026 there are 274 distinct routes and **3 routes carrying two issues each**: `/boards` (#2375, #2793), `/palace-3d` (#2709, #2781), `/settings/embeds` (#2657, #2742). The `/settings/devices` and `/settings/shortcuts` collisions (#2767 and #2768 against #2770 and #2771) have already been resolved by closing the later pair.

Three double-counted routes out of 274, as of that same count, is small, and it is still worth fixing before anything is counted from the register, because a route counted twice reads as twice the work.

## What a mark means

A page carries a mark only when all three hold at `925a9e955`:

1. it cites an implementation path under `apps/` or `packages/` and that path exists;
2. that module is reachable: something in the tree imports it, or it is an app-router entry point (`page`, `layout`, `route`, `template`, `error`, `not-found`, `loading`);
3. a test file whose own name names the module imports it.

Reachability counts both alias imports (`@/...`, `@learning-hub/...`) and relative imports resolved against the importing file, and it counts a module reached through a package barrel. The check does not read the test to see whether it asserts the right thing, so a mark means "the import graph reaches this module and a test that names it imports it", not "the page was driven" and not "it works".

**How many of the marks were driven: none.** All 1,804 come from the census script reading the tree. Zero of them were driven by a person or by a browser, and zero were observed working. The method is the import graph and the test file name; that is the whole claim.

## The queue, section by section

Each section lists what a person could pick up. Where several pages need the same module built or the same test written, they share one line and are listed by their page number inside that section directory; a page that needs work of its own gets its own line.

### 08-ambient-focus

413 pages: 180 reachable, 179 unproven, 1 unwired, 26 absent, 27 unspecified. **206 unfinished.**

**Absent (26).** The page names a module that does not exist, so the work is to build it.

- build `packages/core/src/focus-soundscape.ts` - 24 pages: `54`, `55`, `60`, `61`, `66`, `69`, `98`, `113`, `116`, `131`, `163`, `167`, `168`, `181`, `250`, `257`, `259`, `264`, `273`, `275`, `278`, `381`, `384`, `387`
- build `apps/web/src/components/SoundscapeBar.tsx`, `packages/core/src/focus-soundscape.ts` - 2 pages: `104`, `107`

**Unwired (1).** The module exists and nothing reaches it: the work is a caller, a route or a button.

- `122-the-timer-in-the-tab-title.md` - exists, unreached: `apps/web/app/layout.tsx`

**Unproven (179).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `apps/web/src/lib/audio-engine.ts` - 73 pages: `24`, `41`, `43`, `46`, `47`, `49`, `57`, `59`, `62`, `64`, `65`, `67`, `80`, `89`, `92`, `94`, `100`, `111`, `112`, `120`, `123`, `125`, `126`, `128`, `134`, `136`, `138`, `173`, `175`, `176`, `178`, `180`, `192`, `193`, `195`, `199`, `200`, `202`, `205`, `212`, `215`, `225`, `226`, `228`, `230`, `235`, `239`, `240`, `246`, `253`, `284`, `286`, `322`, `324`, `326`, `328`, `331`, `333`, `340`, `345`, `349`, `350`, `351`, `354`, `355`, `356`, `357`, `365`, `368`, `371`, `376`, `386`, `388`
- write a test naming `packages/db/src/repos/focus-extras.ts` - 23 pages: `149`, `155`, `157`, `158`, `159`, `160`, `162`, `164`, `166`, `170`, `171`, `174`, `179`, `182`, `189`, `191`, `194`, `207`, `266`, `272`, `281`, `348`, `358`
- write a test naming `apps/web/src/lib/audio-graph.ts` - 13 pages: `63`, `97`, `109`, `156`, `172`, `208`, `234`, `236`, `241`, `299`, `335`, `342`, `363`
- write a test naming `packages/db/src/repos/audio.ts` - 12 pages: `209`, `231`, `237`, `238`, `242`, `265`, `268`, `287`, `343`, `346`, `353`, `359`
- write a test naming `apps/web/app/focus/page.tsx` - 11 pages: `14`, `23`, `31`, `37`, `397`, `398`, `403`, `406`, `407`, `408`, `412`
- write a test naming `apps/web/src/lib/use-global-timer.tsx` - 8 pages: `115`, `117`, `177`, `183`, `185`, `186`, `190`, `410`
- write a test naming `apps/web/src/components/dashboard/widgets.tsx` - 6 pages: `121`, `135`, `140`, `144`, `145`, `147`
- write a test naming `apps/web/src/lib/plugins.ts` - 5 pages: `45`, `48`, `51`, `53`, `56`
- write a test naming `packages/core/src/focus-lock/battery.ts` - 5 pages: `42`, `44`, `79`, `105`, `118`
- write a test naming `packages/core/src/focus-lock/index.ts` - 3 pages: `391`, `392`, `401`
- write a test naming `apps/web/src/lib/shortcut-overrides.ts` - 2 pages: `108`, `133`
- write a test naming `apps/web/src/lib/speech.ts` - 2 pages: `50`, `101`
- write a test naming `packages/db/src/repos/focus-lock.ts` - 2 pages: `390`, `396`
- `196-the-language-the-app-opens-in.md` - needs a test naming `apps/web/app/layout.tsx`
- `95-voice-start.md` - needs a test naming `apps/web/app/review/page.tsx`
- `400-the-blocked-attempt-the-extension-reports.md` - needs a test naming `apps/web/src/components/MaxFocusSessionHistory.tsx`
- `01-ambient-focus-space.md` - needs a test naming `apps/web/src/components/ambient/SceneAudioControl.tsx`
- `72-privacy-screen.md` - needs a test naming `apps/web/src/components/pages/StoragePressurePanel.tsx`
- `409-the-max-focus-notifier-and-the-toasts-it-repeats-or-drops.md` - needs a test naming `apps/web/src/lib/use-max-focus-notifier.tsx`
- `394-saved-allowlist-presets-for-max-focus.md` - needs a test naming `apps/web/src/server/handlers/focus/allowlists/[id]/route.ts`
- `395-the-pin-gate-on-a-max-focus-exit.md` - needs a test naming `apps/web/src/server/handlers/focus/max/exit/route.ts`
- `393-the-signed-lock-proof-for-the-browser-extension.md` - needs a test naming `apps/web/src/server/handlers/focus/max/route.ts`
- `211-a-scene-the-user-pins.md` - needs a test naming `packages/core/src/archive-limits.ts`
- `52-digits-and-times.md` - needs a test naming `packages/core/src/design-tokens/index.ts`
- `389-the-hands-free-card-queue-and-its-session-log.md` - needs a test naming `packages/db/src/limits.ts`
- `F20-F22-paired-sessions-and-moving-a-session-decision.md` - needs a test naming `packages/db/src/migrations/index.ts`
- `165-a-reminder-that-arrives-while-the-app-is-closed.md` - needs a test naming `packages/db/src/repos/habits.ts`

**Unspecified (27).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 07-design-marketplace

405 pages: 268 reachable, 132 unproven, 0 unwired, 0 absent, 5 unspecified. **132 unfinished.**

**Unproven (132).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `apps/web/src/lib/plugins.ts` - 62 pages: `33`, `42`, `45`, `49`, `51`, `52`, `53`, `54`, `55`, `56`, `57`, `58`, `59`, `60`, `61`, `62`, `63`, `64`, `65`, `66`, `67`, `68`, `69`, `70`, `71`, `72`, `73`, `74`, `75`, `76`, `77`, `78`, `79`, `80`, `81`, `82`, `83`, `84`, `85`, `86`, `87`, `88`, `89`, `91`, `93`, `94`, `95`, `96`, `97`, `98`, `99`, `100`, `101`, `102`, `103`, `104`, `105`, `106`, `107`, `108`, `109`, `111`
- write a test naming `packages/core/src/online/index.ts` - 40 pages: `09`, `18`, `20`, `21`, `112`, `113`, `114`, `115`, `117`, `118`, `121`, `125`, `127`, `128`, `130`, `131`, `132`, `134`, `135`, `136`, `137`, `138`, `139`, `140`, `141`, `142`, `144`, `145`, `146`, `147`, `149`, `150`, `153`, `156`, `157`, `159`, `160`, `162`, `165`, `167`
- write a test naming `packages/db/src/repos/online.ts` - 9 pages: `151`, `152`, `154`, `158`, `163`, `164`, `166`, `168`, `169`
- write a test naming `packages/core/src/design-tokens/index.ts` - 6 pages: `12`, `13`, `14`, `15`, `16`, `17`
- write a test naming `apps/web/app/world/page.tsx` - 5 pages: `388`, `389`, `395`, `399`, `400`
- write a test naming `apps/web/src/lib/three/ItemPreview.ts` - 3 pages: `397`, `403`, `404`
- write a test naming `packages/db/src/repos/images.ts` - 2 pages: `239`, `386`
- `01-design-systems.md` - needs a test naming `apps/web/app/layout.tsx`
- `04-browse-install-offline.md` - needs a test naming `apps/web/app/online/page.tsx`
- `401-the-floating-island-terrain-its-heights-and-a-mushroom-in-the-pond.md` - needs a test naming `apps/web/src/lib/three/LowPolyTerrain.ts`
- `224-a-listing-whose-screenshots-a-reader-hides.md` - needs a test naming `apps/web/src/lib/use-api-error.ts`
- `19-publisher-test-harness.md` - needs a test naming `packages/core/src/design-tokens/harness.ts`

**Unspecified (5).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 09-collab-sync-ai

186 pages: 38 reachable, 96 unproven, 3 unwired, 31 absent, 18 unspecified. **130 unfinished.**

**Absent (31).** The page names a module that does not exist, so the work is to build it.

- `124-pomodoro-phases-in-rooms.md` - build `apps/web/src/study-room/clock-offset.ts`, `apps/web/src/study-room/phase-notice.ts`
- `100-raise-hand-in-study-rooms.md` - build `apps/web/src/study-room/hand-a11y.ts`
- `120-room-delivery-and-reconnect.md` - build `apps/web/src/study-room/reconnect.ts`
- `115-access-requests.md` - build `packages/core/src/access/answer.ts`, `packages/core/src/access/approvers.ts`, `packages/core/src/access/request-privacy.ts`
- `117-ai-request-queue-and-limits.md` - build `packages/core/src/ai/cancel.ts`, `packages/core/src/ai/limit.ts`, `packages/core/src/ai/queue-tabs.ts`
- `45-the-assistant-in-a-deck.md` - build `packages/core/src/ai/deck-caps.ts`, `packages/core/src/ai/deck-context.ts`, `packages/core/src/ai/deck-insert.ts`
- `119-ai-answer-feedback.md` - build `packages/core/src/ai/feedback-privacy.ts`, `packages/core/src/ai/feedback-shared.ts`, `packages/core/src/ai/feedback-young.ts`
- `93-code-in-shared-cards.md` - build `packages/core/src/code/block.ts`, `packages/core/src/code/cards.ts`, `packages/core/src/code/display.ts`
- `68-connection-states-in-collaboration.md` - build `packages/core/src/collab/conn-state.ts`, `packages/core/src/collab/grace.ts`, `packages/core/src/collab/offline-message.ts`
- `121-collab-feature-switches.md` - build `packages/core/src/features/client.ts`, `packages/core/src/features/emergency.ts`, `packages/core/src/features/graph.ts`
- `89-finding-text-in-a-shared-page.md` - build `packages/core/src/find/deck.ts`, `packages/core/src/find/live.ts`, `packages/core/src/find/options.ts`
- `85-first-run-in-a-workspace.md` - build `packages/core/src/firstrun/empty-states.ts`, `packages/core/src/firstrun/hints.ts`, `packages/core/src/firstrun/join-mid.ts`
- `95-personal-highlights-in-shared-pages.md` - build `packages/core/src/highlights/a11y.ts`, `packages/core/src/highlights/list.ts`, `packages/core/src/highlights/model.ts`
- `81-deep-links-and-qr-codes.md` - build `packages/core/src/links/deep.ts`, `packages/core/src/links/lifecycle.ts`, `packages/core/src/links/open.ts`
- `90-math-in-shared-content.md` - build `packages/core/src/math/a11y.ts`, `packages/core/src/math/cards.ts`, `packages/core/src/math/concurrent.ts`
- `76-time-limited-membership.md` - build `packages/core/src/members/end-actions.ts`, `packages/core/src/members/end-apply.ts`, `packages/core/src/members/end-bulk.ts`
- `86-member-data-requests.md` - build `packages/core/src/mydata/format.ts`, `packages/core/src/mydata/limits.ts`, `packages/core/src/mydata/name-policy.ts`
- `113-snooze-notifications.md` - build `packages/core/src/notify/order.ts`, `packages/core/src/notify/page-snooze.ts`, `packages/core/src/notify/snooze-list.ts`
- `65-study-pairs.md` - build `packages/core/src/pairs/chat.ts`, `packages/core/src/pairs/membership.ts`, `packages/core/src/pairs/model.ts`
- `102-follow-mode-in-shared-pages.md` - build `packages/core/src/presence/follow-layout.ts`, `packages/core/src/presence/follow-policy.ts`, `packages/core/src/presence/follow-rate.ts`
- `109-idle-and-away-status.md` - build `packages/core/src/presence/status-a11y.ts`, `packages/core/src/presence/status-notify.ts`, `packages/core/src/presence/status-privacy.ts`
- `99-link-previews-in-shared-pages.md` - build `packages/core/src/previews/fetch.ts`, `packages/core/src/previews/limits.ts`, `packages/core/src/previews/model.ts`
- `96-emoji-reactions-on-shared-content.md` - build `packages/core/src/reactions/limits.ts`, `packages/core/src/reactions/merge.ts`, `packages/core/src/reactions/model.ts`
- `82-live-rooms-on-weak-devices.md` - build `packages/core/src/rooms/background.ts`, `packages/core/src/rooms/battery.ts`, `packages/core/src/rooms/large-room.ts`
- `107-removing-people-from-study-rooms.md` - build `packages/core/src/rooms/bans.ts`, `packages/core/src/rooms/report.ts`, `packages/core/src/rooms/young-moderation.ts`
- `125-room-review-counts-and-recap.md` - build `packages/core/src/rooms/recap-privacy.ts`, `packages/core/src/rooms/recap-share.ts`, `packages/core/src/rooms/recap.ts`
- `51-scheduling-a-shared-session-across-time-zones.md` - build `packages/core/src/sessions/change.ts`, `packages/core/src/sessions/dst.ts`, `packages/core/src/sessions/ics.ts`
- `83-sound-cues-in-collaboration.md` - build `packages/core/src/sound/a11y.ts`, `packages/core/src/sound/devices.ts`, `packages/core/src/sound/events.ts`
- `97-spell-check-in-shared-pages.md` - build `packages/core/src/spell/check.ts`, `packages/core/src/spell/dictionary.ts`, `packages/core/src/spell/schedule.ts`
- `112-unread-markers-in-shared-pages.md` - build `packages/core/src/unread/count.ts`, `packages/core/src/unread/jump.ts`, `packages/core/src/unread/large.ts`
- `77-workspace-freeze.md` - build `packages/core/src/workspaces/freeze-jobs.ts`, `packages/core/src/workspaces/freeze-notify.ts`, `packages/core/src/workspaces/freeze-offline.ts`

**Unwired (3).** The module exists and nothing reaches it: the work is a caller, a route or a button.

- `123-badges-and-push-for-collab.md` - exists, unreached: `apps/web/public/sw.js`
- `20-collaboration-on-mobile.md` - exists, unreached: `apps/web/public/sw.js`
- `26-collaboration-on-a-slow-connection.md` - exists, unreached: `apps/web/public/sw.js`

**Unproven (96).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/db/src/schema.ts` - 35 pages: `12`, `14`, `18`, `23`, `24`, `25`, `27`, `28`, `29`, `32`, `34`, `35`, `36`, `38`, `39`, `46`, `47`, `50`, `52`, `53`, `55`, `56`, `57`, `58`, `62`, `64`, `67`, `71`, `73`, `74`, `75`, `78`, `79`, `92`, `94`
- write a test naming `packages/core/src/share-channels/engine.ts` - 16 pages: `11`, `13`, `19`, `31`, `41`, `48`, `60`, `80`, `84`, `88`, `91`, `128`, `129`, `131`, `132`, `133`
- write a test naming `packages/core/src/online/index.ts` - 14 pages: `61`, `63`, `69`, `72`, `87`, `98`, `101`, `103`, `104`, `108`, `111`, `116`, `122`, `138`
- write a test naming `apps/web/public/sw.js` - 5 pages: `30`, `42`, `49`, `54`, `66`
- write a test naming `apps/web/src/components/ShareChannelsPanel.tsx` - 4 pages: `158`, `159`, `160`, `161`
- write a test naming `apps/web/app/shared/detail/page.tsx` - 2 pages: `174`, `175`
- write a test naming `packages/db/src/share-channel-sync.ts` - 2 pages: `04`, `150`
- `185-raid-screen-and-launch.md` - needs a test naming `apps/web/app/online/page.tsx`
- `176-shared-page-and-cli-hosting-lines.md` - needs a test naming `apps/web/app/shared/page.tsx`
- `157-channel-updates-banner.md` - needs a test naming `apps/web/src/components/ChannelUpdatesBanner.tsx`
- `06-notification-routing.md` - needs a test naming `apps/web/src/server/handlers/notifications/log/route.ts`
- `09-search-shared-content.md` - needs a test naming `packages/core/src/ai/prompts.ts`
- `105-turn-in-shared-pages.md` - needs a test naming `packages/core/src/assignments/deadline.ts`
- `118-mixed-direction-shared-editing.md` - needs a test naming `packages/core/src/editor/direction.ts`
- `33-workspace-health.md` - needs a test naming `packages/core/src/health/index.ts`
- `22-moderation-and-reporting.md` - needs a test naming `packages/core/src/moderation/actions.ts`
- `110-page-slugs-and-links.md` - needs a test naming `packages/core/src/pages/slug.ts`
- `171-channel-collection-model.md` - needs a test naming `packages/core/src/share-channels/collections.ts`
- `169-proposal-operations.md` - needs a test naming `packages/core/src/share-channels/proposals.ts`
- `170-library-to-channel-mapping.md` - needs a test naming `packages/core/src/share-channels/publish.ts`
- `15-workspace-lifecycle.md` - needs a test naming `packages/db/src/migrations/runner.ts`
- `168-channel-analytics-and-stats.md` - needs a test naming `packages/db/src/repos/share-channel-analytics.ts`
- `173-channel-collection-store.md` - needs a test naming `packages/db/src/repos/share-channel-collections.ts`
- `166-hosted-channel-store.md` - needs a test naming `packages/db/src/repos/share-channel-host.ts`
- `167-channel-proposal-store.md` - needs a test naming `packages/db/src/repos/share-channel-proposals.ts`

**Unspecified (18).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 11-permissions-security

142 pages: 23 reachable, 54 unproven, 0 unwired, 64 absent, 1 unspecified. **118 unfinished.**

**Absent (64).** The page names a module that does not exist, so the work is to build it.

- `39-acting-for-someone-else.md` - build `apps/web/src/app/workspace/[id]/members/delegations.tsx`, `apps/web/src/app/workspace/[id]/security/delegations.tsx`, `packages/core/src/db/schema.ts`
- `60-getting-back-in-after-losing-a-phone.md` - build `apps/web/src/components/accounts/lost-device.tsx`, `packages/core/src/accounts/recovery.ts`, `packages/core/src/permissions/audit-events.ts`
- `38-denial-messages.md` - build `apps/web/src/components/denial.tsx`, `apps/web/src/components/error-state.tsx`, `apps/web/src/server/handlers/access-requests/route.ts`
- `33-legal-hold.md` - build `apps/web/src/components/held-banner.tsx`, `apps/web/src/server/handlers/workspaces/holds/route.ts`, `packages/core/src/compliance/holds.ts`
- `28-access-simulation-and-explanations.md` - build `apps/web/src/components/simulation-banner.tsx`, `apps/web/src/server/handlers/items/access/explain/route.ts`, `packages/core/src/permissions/dry-run.ts`
- `51-browser-hardening-headers.md` - build `apps/web/src/lib/csrf.ts`, `apps/web/src/lib/session-cookie.ts`, `apps/web/src/middleware/csp.ts`
- `10-policy-interactions.md` - build `packages/core/src/audit/export.ts`, `packages/core/src/host-policy.ts`, `packages/core/src/policies/break-glass.ts`
- `23-workspace-templates.md` - build `packages/core/src/audit/write.ts`, `packages/core/src/templates/apply.ts`, `packages/core/src/templates/export.ts`
- `62-permissions-on-a-calendar-and-its-events.md` - build `packages/core/src/calendar/delegation.ts`, `packages/core/src/calendar/share.ts`
- `64-permissions-while-people-edit-at-the-same-time.md` - build `packages/core/src/collab/comments.ts`, `packages/core/src/collab/merge.ts`, `packages/core/src/collab/presence.ts`
- `43-merging-and-splitting-workspaces.md` - build `packages/core/src/db/schema.ts`, `packages/core/src/jobs/workspace-merge.ts`, `packages/core/src/permissions/audit.ts`
- `49-trusted-domains.md` - build `packages/core/src/db/schema.ts`, `packages/core/src/permissions/audit.ts`, `packages/core/src/permissions/domain-disputes.ts`
- `46-two-people-for-the-sharpest-actions.md` - build `packages/core/src/db/schema.ts`, `packages/core/src/permissions/audit.ts`, `packages/core/src/permissions/dual-control.ts`
- `68-permissions-on-the-preview-of-a-file.md` - build `packages/core/src/files/preview.ts`
- `69-permissions-on-a-form-and-its-answers.md` - build `packages/core/src/forms/responses.ts`
- `56-recordings-and-transcripts.md` - build `packages/core/src/meetings/recording.ts`, `packages/core/src/meetings/transcript.ts`
- `14-notifications-and-message-surfaces.md` - build `packages/core/src/notifications/access.ts`, `packages/core/src/notifications/delivery.ts`, `packages/core/src/notifications/email.ts`
- `25-digests-vs-access-changes.md` - build `packages/core/src/notifications/access.ts`, `packages/core/src/notifications/digest.ts`, `packages/core/src/notifications/prefs.ts`
- `47-deleting-a-workspace-and-its-data.md` - build `packages/core/src/permissions/account-delete.ts`, `packages/core/src/permissions/item-delete.ts`, `packages/core/src/permissions/workspace-delete.ts`
- `61-when-two-owners-disagree.md` - build `packages/core/src/permissions/approvals.ts`
- `135-attendance-and-check-in-records.md` - build `packages/core/src/permissions/attendance.ts`
- `110-who-may-read-the-record-of-permission-changes.md` - build `packages/core/src/permissions/audit-read.ts`
- `128-actions-done-to-many-items-at-once.md` - build `packages/core/src/permissions/bulk.ts`
- `118-a-whiteboard-shared-by-a-group.md` - build `packages/core/src/permissions/canvas.ts`
- `63-permissions-when-a-workspace-changes-hands.md` - build `packages/core/src/permissions/deal-room.ts`
- `57-who-can-see-that-someone-was-denied.md` - build `packages/core/src/permissions/denial-visibility.ts`
- `116-the-list-of-members-and-who-can-browse-it.md` - build `packages/core/src/permissions/directory.ts`
- `129-invitations-to-an-event-and-who-sees-the-replies.md` - build `packages/core/src/permissions/events.ts`
- `139-an-exam-where-access-is-narrowed-for-a-while.md` - build `packages/core/src/permissions/exam-mode.ts`
- `109-printing-and-exporting-a-shared-item-to-paper-or-p.md` - build `packages/core/src/permissions/export.ts`
- `105-a-calendar-feed-read-by-a-program.md` - build `packages/core/src/permissions/feed.ts`
- `133-a-discussion-forum-and-its-moderators.md` - build `packages/core/src/permissions/forum.ts`
- `136-a-shared-glossary-many-people-edit.md` - build `packages/core/src/permissions/glossary.ts`
- `108-a-message-arriving-by-email-into-an-item.md` - build `packages/core/src/permissions/inbound.ts`
- `107-an-item-linked-from-another-item.md` - build `packages/core/src/permissions/links.ts`
- `134-a-shared-library-of-images-and-files.md` - build `packages/core/src/permissions/media-library.ts`
- `140-a-one-to-one-mentor-pairing.md` - build `packages/core/src/permissions/mentoring.ts`
- `138-booking-a-slot-with-a-tutor.md` - build `packages/core/src/permissions/office-hours.ts`
- `132-peer-review-where-reviewers-may-stay-unnamed.md` - build `packages/core/src/permissions/peer-review.ts`
- `126-a-token-a-person-makes-for-their-own-script.md` - build `packages/core/src/permissions/personal-tokens.ts`
- `114-a-poll-and-who-sees-the-answers.md` - build `packages/core/src/permissions/polls.ts`
- `115-presence-typing-and-who-is-looking.md` - build `packages/core/src/permissions/presence.ts`
- `113-what-other-people-see-on-a-person-profile.md` - build `packages/core/src/permissions/profile.ts`
- `122-progress-and-grades-and-who-can-see-them.md` - build `packages/core/src/permissions/progress.ts`
- `124-comments-left-by-the-public.md` - build `packages/core/src/permissions/public-comments.ts`
- `137-a-quiz-and-who-can-see-the-answers.md` - build `packages/core/src/permissions/quiz.ts`
- `112-reactions-and-who-can-see-them.md` - build `packages/core/src/permissions/reactions.ts`
- `130-a-reading-list-that-people-share.md` - build `packages/core/src/permissions/reading-list.ts`
- `127-reminders-about-items-other-people-can-see.md` - build `packages/core/src/permissions/reminders.ts`
- `111-a-shared-queue-of-requests.md` - build `packages/core/src/permissions/requests.ts`
- `117-answers-collected-from-people-outside-the-workspac.md` - build `packages/core/src/permissions/responses.ts`
- `106-an-item-that-is-deleted-and-then-restored.md` - build `packages/core/src/permissions/restore.ts`
- `125-a-school-year-that-rolls-over.md` - build `packages/core/src/permissions/rollover.ts`
- `123-a-study-room-people-join-and-leave.md` - build `packages/core/src/permissions/rooms.ts`
- `121-saved-searches-and-shared-filters.md` - build `packages/core/src/permissions/saved.ts`
- `120-a-series-of-meeting-notes.md` - build `packages/core/src/permissions/series.ts`
- `141-a-shared-study-streak.md` - build `packages/core/src/permissions/streaks.ts`
- `131-a-translator-working-on-someone-else-item.md` - build `packages/core/src/permissions/translation.ts`
- `119-who-can-see-the-history-of-an-item.md` - build `packages/core/src/permissions/versions.ts`
- `24-settings-catalog.md` - build `packages/core/src/privacy/archive.ts`, `packages/core/src/settings/catalog.ts`, `packages/core/src/settings/impact.ts`
- `65-permissions-on-a-saved-search.md` - build `packages/core/src/search/saved.ts`
- `58-permissions-on-a-document-that-has-to-be-signed.md` - build `packages/core/src/signing/completion.ts`, `packages/core/src/signing/fields.ts`, `packages/core/src/signing/identity.ts`
- `67-someone-asking-to-join-a-workspace.md` - build `packages/core/src/workspace/join-requests.ts`
- `66-pinning-something-to-the-top.md` - build `packages/core/src/workspace/pins.ts`

**Unproven (54).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/core/src/permissions/index.ts` - 47 pages: `11`, `13`, `15`, `16`, `19`, `20`, `21`, `35`, `36`, `37`, `48`, `52`, `59`, `71`, `72`, `73`, `74`, `75`, `76`, `77`, `78`, `79`, `80`, `81`, `82`, `83`, `84`, `85`, `86`, `87`, `88`, `89`, `90`, `91`, `92`, `93`, `94`, `95`, `96`, `97`, `98`, `99`, `100`, `101`, `102`, `103`, `104`
- write a test naming `packages/core/src/share/index.ts` - 3 pages: `44`, `54`, `70`
- `08-admin-and-enterprise.md` - needs a test naming `apps/web/app/settings/security/page.tsx`
- `26-automations-and-jobs.md` - needs a test naming `packages/core/src/automations/runner.ts`
- `18-data-residency.md` - needs a test naming `packages/core/src/regions/index.ts`
- `30-embedding-and-headers.md` - needs a test naming `packages/core/src/share-channels/engine.ts`

**Unspecified (1).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 26-local-sync-device-discovery

307 pages: 116 reachable, 68 unproven, 1 unwired, 22 absent, 100 unspecified. **91 unfinished.**

**Absent (22).** The page names a module that does not exist, so the work is to build it.

- build `packages/core/src/local-sync/discovery.ts` - 2 pages: `78`, `79`
- `311-root-mds-b.md` - build `apps/web/package.js`, `apps/web/tsconfig.js`
- `23-data-lifecycle.md` - build `packages/core/src/discovery/identity.ts`, `packages/core/src/discovery/trust-store.ts`
- `13-pairing-ux.md` - build `packages/core/src/discovery/pairing.ts`, `packages/core/src/discovery/trust-store.ts`
- `52-settings-failure-modes.md` - build `packages/core/src/local-sync/auto-sync.ts`, `packages/core/src/settings.ts`
- `70-multihoming-edge.md` - build `packages/core/src/local-sync/connect.ts`, `packages/core/src/local-sync/discovery.ts`, `packages/core/src/local-sync/reachability.ts`
- `81-background-limits-edge.md` - build `packages/core/src/local-sync/coordinator.ts`
- `75-lan-cloud-interaction-edge.md` - build `packages/core/src/local-sync/coordinator.ts`, `packages/core/src/local-sync/discovery.ts`
- `49-discovery-scale-edge.md` - build `packages/core/src/local-sync/devices.ts`, `packages/core/src/local-sync/discovery.ts`
- `46-nat-and-firewall.md` - build `packages/core/src/local-sync/discovery.ts`, `packages/core/src/local-sync/reachability.ts`, `packages/core/src/local-sync/tls.ts`
- `67-apple-discovery-edge.md` - build `packages/core/src/local-sync/discovery.ts`, `packages/core/src/local-sync/reachability.ts`, `packages/core/src/local-sync/transport.ts`
- `56-manual-connect-edge.md` - build `packages/core/src/local-sync/manual.ts`, `packages/core/src/local-sync/tls.ts`
- `72-merge-rules-edge.md` - build `packages/core/src/local-sync/merge.ts`
- `34-one-shot-receive.md` - build `packages/core/src/local-sync/one-shot.ts`
- `57-one-shot-receive-edge.md` - build `packages/core/src/local-sync/oneshot.ts`
- `69-poor-networks-edge.md` - build `packages/core/src/local-sync/reachability.ts`, `packages/core/src/local-sync/testing.ts`, `packages/core/src/local-sync/transfer.ts`
- `80-storage-pressure-edge.md` - build `packages/core/src/local-sync/storage.ts`, `packages/core/src/local-sync/transfer.ts`, `packages/core/src/local-sync/transport.ts`
- `53-observability-failure-modes.md` - build `packages/core/src/local-sync/telemetry.ts`
- `83-release-testing-edge.md` - build `packages/core/src/local-sync/testing.ts`
- `64-lan-server-lifecycle-edge.md` - build `packages/core/src/local-sync/tls.ts`
- `71-wire-format-edge.md` - build `packages/core/src/local-sync/transfer.ts`, `packages/core/src/local-sync/wire.ts`

**Unwired (1).** The module exists and nothing reaches it: the work is a caller, a route or a button.

- `310-root-mds-a.md` - exists, unreached: `apps/web/proxy.ts`

**Unproven (68).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/core/src/dualprocess/cognitive-forcing-engine.ts` - 2 pages: `192`, `289`
- write a test naming `packages/db/src/repos/league-remote-sync.ts` - 2 pages: `110`, `185`
- `290-fatigue-b-arena.md` - needs a test naming `apps/web/app/arena-3d/page.tsx`
- `285-config-ci.md` - needs a test naming `apps/web/next.config.ts`
- `303-lib-final-web-config.md` - needs a test naming `apps/web/playwright.config.ts`
- `280-comps-b.md` - needs a test naming `apps/web/src/components/AnalogicalTransferStudio.tsx`
- `279-extension-b-comps-a.md` - needs a test naming `apps/web/src/components/AppShell.tsx`
- `210-panels-centers.md` - needs a test naming `apps/web/src/components/CardMinerSheet.tsx`
- `212-course-authoring.md` - needs a test naming `apps/web/src/components/DesirableDifficultyStudio.tsx`
- `302-huds-b-analyzers.md` - needs a test naming `apps/web/src/components/DualCodingAnalyzer.tsx`
- `209-retention-study.md` - needs a test naming `apps/web/src/components/InterleavingSchedulerModal.tsx`
- `211-maxfocus-world-share.md` - needs a test naming `apps/web/src/components/MaxFocusExitGate.tsx`
- `207-dashboard-b-arena.md` - needs a test naming `apps/web/src/components/arena/ArenaCoachMarks.tsx`
- `206-dashboard-widgets-a.md` - needs a test naming `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`
- `208-exam-readiness-tasks.md` - needs a test naming `apps/web/src/components/exam-prep/ExamPrepStudio.tsx`
- `213-three-lib-instrumentation.md` - needs a test naming `apps/web/src/instrumentation.ts`
- `198-migrations-d.md` - needs a test naming `apps/web/src/lib/embeddings-client.ts`
- `279-tags-lib-hooks-a.md` - needs a test naming `apps/web/src/lib/use-api-error.ts`
- `02-android-nsd.md` - needs a test naming `apps/web/src/platform/permissions.ts`
- `215-api-handlers-a.md` - needs a test naming `apps/web/src/server/handlers/achievements/route.ts`
- `230-ai-arena-subroutes.md` - needs a test naming `apps/web/src/server/handlers/ai/feynman/grade/route.ts`
- `269-mcp-tools-a.md` - needs a test naming `apps/web/src/server/handlers/cognitive-load/route.ts`
- `233-curriculum-course-routes.md` - needs a test naming `apps/web/src/server/handlers/curriculum/courses/[id]/certificate/route.ts`
- `234-curriculum-deep-routes.md` - needs a test naming `apps/web/src/server/handlers/curriculum/exam/simulator/route.ts`
- `235-curriculum-learner-routes.md` - needs a test naming `apps/web/src/server/handlers/curriculum/lessons/[id]/route.ts`
- `219-api-handlers-h.md` - needs a test naming `apps/web/src/server/handlers/focus/[id]/route.ts`
- `220-api-handlers-i.md` - needs a test naming `apps/web/src/server/handlers/goals/[id]/route.ts`
- `236-habits-ideas-routes.md` - needs a test naming `apps/web/src/server/handlers/habits/checkin/route.ts`
- `221-api-handlers-m.md` - needs a test naming `apps/web/src/server/handlers/online/buddies/route.ts`
- `222-api-handlers-n.md` - needs a test naming `apps/web/src/server/handlers/practice/successive-relearning/route.ts`
- `229-task-subroutes-c.md` - needs a test naming `apps/web/src/server/handlers/tasks-counters/[id]/increment/route.ts`
- `277-tasks-handlers-a.md` - needs a test naming `apps/web/src/server/handlers/tasks-counters/[id]/route.ts`
- `278-tasks-handlers-b.md` - needs a test naming `apps/web/src/server/handlers/tasks-reminders/[id]/route.ts`
- `227-task-subroutes-a.md` - needs a test naming `apps/web/src/server/handlers/tasks/[id]/archive/route.ts`
- `228-task-subroutes-b.md` - needs a test naming `apps/web/src/server/handlers/tasks/[id]/restore/route.ts`
- `301-huds-a.md` - needs a test naming `apps/web/src/ui/AnalogicalTransferHUD.tsx`
- `205-ui-hud-b.md` - needs a test naming `apps/web/src/ui/AnchoredInstructionHUD.tsx`
- `204-ui-canvas-a.md` - needs a test naming `apps/web/src/ui/ArenaCanvas.tsx`
- `203-ui-chrome-a.md` - needs a test naming `apps/web/src/ui/ErrorBoundary.tsx`
- `214-core-engines-a.md` - needs a test naming `packages/core/src/cognitive-load/intrinsic-load-engine.ts`
- `246-core-modules-e.md` - needs a test naming `packages/core/src/coherence/index.ts`
- `05-apple-local-network.md` - needs a test naming `packages/core/src/discovery/apple-gating.ts`
- `26-service-naming-and-standby.md` - needs a test naming `packages/core/src/discovery/constants.ts`
- `15-observability.md` - needs a test naming `packages/core/src/discovery/diagnostics.ts`
- `20-testing-hooks.md` - needs a test naming `packages/core/src/discovery/network-state.ts`
- `30-mdns-hygiene.md` - needs a test naming `packages/core/src/discovery/querier.ts`
- `248-core-modules-j.md` - needs a test naming `packages/core/src/feynman/index.ts`
- `295-leagues-practice-pf.md` - needs a test naming `packages/core/src/leagues/headtohead.ts`
- `48-data-lifecycle-edge.md` - needs a test naming `packages/core/src/local-sync/attachments.ts`
- `16-transport-selection.md` - needs a test naming `packages/core/src/local-sync/wifi-direct.ts`
- `284-scripts-b.md` - needs a test naming `packages/core/src/update/index.ts`
- `195-migrations-a.md` - needs a test naming `packages/db/src/migrations/001-baseline.ts`
- `196-migrations-b.md` - needs a test naming `packages/db/src/migrations/006-sq3r-reading.ts`
- `197-migrations-c.md` - needs a test naming `packages/db/src/migrations/011-online.ts`
- `199-migrations-e.md` - needs a test naming `packages/db/src/migrations/021-sync-devices.ts`
- `200-migrations-f.md` - needs a test naming `packages/db/src/migrations/024-ultimate-cognitive-expansion.ts`
- `201-migrations-g.md` - needs a test naming `packages/db/src/migrations/029-prototype-exemplar.ts`
- `202-migrations-h.md` - needs a test naming `packages/db/src/migrations/034-sp-task-columns.ts`
- `120-db-migration-system.md` - needs a test naming `packages/db/src/migrations/index.ts`
- `105-db-repos-social-courses.md` - needs a test naming `packages/db/src/repos/curriculum.ts`
- `109-db-repos-extras-spatial.md` - needs a test naming `packages/db/src/repos/focus-extras.ts`
- `186-repos-e.md` - needs a test naming `packages/db/src/repos/notification-center.ts`
- `260-db-repos-i.md` - needs a test naming `packages/db/src/repos/palace3d.ts`
- `112-db-repos-analytics-collections-rif-visual-workload.md` - needs a test naming `packages/db/src/repos/retrieval-forgetting.ts`
- `188-repos-g.md` - needs a test naming `packages/db/src/repos/study-session.ts`
- `309-docs-f.md` - needs a test naming `packages/db/src/schema.ts`

**Unspecified (100).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 04-pages-workspace

110 pages: 35 reachable, 24 unproven, 1 unwired, 48 absent, 2 unspecified. **73 unfinished.**

**Absent (48).** The page names a module that does not exist, so the work is to build it.

- `70-error-states-recents-popout-html-office-import.md` - build `apps/desktop/src/windows.ts`, `apps/web/src/components/RecentList.tsx`, `apps/web/src/lib/paste-sanitize.ts`
- `44-workspace-home-page.md` - build `apps/web/src/app/home/page.tsx`, `apps/web/src/components/home/GuestHome.tsx`, `apps/web/src/components/home/PinnedCards.tsx`
- `100-reader-takedown-shortcut-registry-rebind-detail.md` - build `apps/web/src/app/published/reader-actions.ts`, `apps/web/src/app/published/reader.ts`, `apps/web/src/components/settings/rebind.ts`
- `66-error-states-semantic-bookmarks-query-planner.md` - build `apps/web/src/components/BookmarkGroups.tsx`, `apps/web/src/components/PlanRow.tsx`, `apps/web/src/components/SemanticToggle.tsx`
- `67-error-states-grouping-jump-create-breadcrumbs.md` - build `apps/web/src/components/Breadcrumbs.tsx`, `apps/web/src/components/CreateRow.tsx`, `apps/web/src/components/JumpList.tsx`
- `69-error-states-sidebar-sections-filter-badges-pins.md` - build `apps/web/src/components/NavBadge.tsx`, `apps/web/src/components/SidebarFilter.tsx`, `apps/web/src/components/SidebarSection.tsx`
- `72-error-states-html-pdf-print-export.md` - build `apps/web/src/components/PrintSettings.tsx`, `apps/web/src/lib/pdf-export.ts`, `apps/web/src/lib/pdf-layout.ts`
- `54-locale-and-time.md` - build `apps/web/src/components/RelativeTime.tsx`, `packages/core/src/dates/calendar.ts`, `packages/core/src/dates/digits.ts`
- `46-quick-capture-inbox.md` - build `apps/web/src/components/capture/CaptureDialog.tsx`, `apps/web/src/components/capture/Inbox.tsx`, `apps/web/src/lib/share-target.ts`
- `37-pages-on-the-calendar.md` - build `apps/web/src/components/editor/DateMention.tsx`, `apps/web/src/components/editor/DateReminder.tsx`, `apps/web/src/components/pages/DateMentions.tsx`
- `47-person-mentions.md` - build `apps/web/src/components/editor/MentionChip.tsx`, `apps/web/src/components/mentions/MentionList.tsx`, `packages/core/src/mentions/notify.ts`
- `57-large-page-safeguards.md` - build `apps/web/src/components/editor/VirtualBlocks.tsx`, `packages/core/src/pages/change-batches.ts`, `packages/core/src/pages/import-split.ts`
- `27-import-from-other-tools.md` - build `apps/web/src/components/import/ImportReport.tsx`, `packages/core/src/import/enex.ts`, `packages/core/src/import/logseq.ts`
- `41-members-directory-and-profiles.md` - build `apps/web/src/components/members/Directory.tsx`, `apps/web/src/components/members/Groups.tsx`, `apps/web/src/components/members/ProfileForm.tsx`
- `77-error-states-trash-links-retention-mobile-tree.md` - build `apps/web/src/components/mobile/RowMenu.tsx`, `apps/web/src/components/mobile/TreeDrawer.tsx`, `apps/web/src/components/mobile/TreeReorder.tsx`
- `98-split-peek-restore-mobile-switcher-detail.md` - build `apps/web/src/components/mobile/switcher-cards.ts`, `apps/web/src/components/mobile/switcher-dialog.ts`, `apps/web/src/components/peek/content.ts`
- `91-onboarding-failures-a11y-reading-mode-detail.md` - build `apps/web/src/components/onboarding/a11y.ts`, `apps/web/src/components/pages/reading-mode.ts`, `apps/web/src/components/pages/reading-state.ts`
- `90-workspace-sync-first-run-empty-import-detail.md` - build `apps/web/src/components/onboarding/skip.ts`, `apps/web/src/components/onboarding/steps.ts`, `apps/web/src/components/workspace/sync-state.ts`
- `76-error-states-header-strip-sidebar-customization-layout.md` - build `apps/web/src/components/pages/HeaderStrip.tsx`, `apps/web/src/lib/layout-keys.ts`, `apps/web/src/lib/sidebar-layout.ts`
- `74-error-states-inline-db-linked-views-row-pages.md` - build `apps/web/src/components/pages/LinkedViewBlock.tsx`, `apps/web/src/components/pages/RowPage.tsx`, `packages/core/src/pages/db-convert.ts`
- `75-error-states-danger-properties-locks.md` - build `apps/web/src/components/pages/LockBanner.tsx`, `apps/web/src/components/pages/PropertyRow.tsx`, `apps/web/src/components/workspace/DangerDialog.tsx`
- `53-find-and-replace.md` - build `apps/web/src/components/pages/ReplacePreview.tsx`, `packages/core/src/pages/replace-limits.ts`, `packages/core/src/pages/replace-match.ts`
- `38-progress-and-rollups-in-pages.md` - build `apps/web/src/components/pages/Target.tsx`, `apps/web/src/components/pages/TaskRollup.tsx`, `apps/web/src/components/sidebar/ProgressRing.tsx`
- `82-identity-description-badges-tree-share-detail.md` - build `apps/web/src/components/pages/badge-states.ts`, `apps/web/src/components/pages/badges.ts`, `apps/web/src/components/pages/tree-identity.ts`
- `80-create-offline-states-a11y-cover-detail.md` - build `apps/web/src/components/pages/create-a11y.ts`, `apps/web/src/components/pages/create-date-a11y.ts`, `packages/core/src/pages/cover-asset.ts`
- `94-display-reset-a11y-template-grammar-save-detail.md` - build `apps/web/src/components/pages/display-a11y.ts`, `apps/web/src/lib/display-prefs.ts`, `packages/core/src/pages/display-reset-all.ts`
- `85-page-info-a11y-checks-settings-outline-detail.md` - build `apps/web/src/components/pages/info-panel.ts`, `apps/web/src/components/pages/outline-scroll.ts`, `apps/web/src/components/pages/outline-tree.ts`
- `92-display-width-typography-measure-header-detail.md` - build `apps/web/src/components/pages/sticky-focus.ts`, `apps/web/src/components/pages/sticky-header.ts`, `packages/core/src/pages/font-fallback.ts`
- `83-palette-actions-keyboard-states-preview-detail.md` - build `apps/web/src/components/palette/degraded.ts`, `apps/web/src/components/palette/hints.ts`, `apps/web/src/components/palette/preview-load.ts`
- `86-search-experience-states-detail.md` - build `apps/web/src/components/search/facets.ts`, `apps/web/src/components/search/filter-url.ts`, `apps/web/src/components/search/request.ts`
- `51-admin-trash.md` - build `apps/web/src/components/settings/AdminTrash.tsx`, `packages/core/src/pages/admin-purge.ts`, `packages/core/src/pages/admin-restore.ts`
- `43-page-audit-log.md` - build `apps/web/src/components/settings/AuditViewer.tsx`, `apps/web/src/components/settings/MyAudit.tsx`, `packages/core/src/audit/alerts.ts`
- `49-guest-access-expiry.md` - build `apps/web/src/components/settings/ExpiringShares.tsx`, `packages/core/src/sharing/enforce.ts`, `packages/core/src/sharing/expiry.ts`
- `34-page-ownership-and-transfer.md` - build `apps/web/src/components/settings/Reassign.tsx`, `apps/web/src/components/share/Transfer.tsx`, `apps/web/src/components/spaces/Claim.tsx`
- `42-workspace-usage-and-limits-panel.md` - build `apps/web/src/components/settings/UsageBreakdown.tsx`, `apps/web/src/components/settings/UsagePanel.tsx`, `packages/core/src/limits/index.ts`
- `32-tree-ordering-and-drag-drop.md` - build `apps/web/src/components/sidebar/TreeDnd.tsx`, `apps/web/src/components/sidebar/VirtualTree.tsx`, `apps/web/src/components/sidebar/useTreeMoveKeys.ts`
- `31-multi-select-and-bulk-tree-actions.md` - build `apps/web/src/components/sidebar/TreeSelection.tsx`, `apps/web/src/components/sidebar/useTreeSelectKeys.ts`, `packages/core/src/pages/bulk-move.ts`
- `97-quick-switch-bookmarks-tabs-keyboard-detail.md` - build `apps/web/src/components/tabs/keyboard.ts`, `apps/web/src/components/tabs/reopen.ts`, `apps/web/src/components/tabs/strip.ts`
- `95-template-apply-picker-versions-scope-detail.md` - build `apps/web/src/components/templates/picker-preview.ts`, `apps/web/src/components/templates/picker.ts`, `packages/core/src/templates/access.ts`
- `93-reading-position-display-scope-density-print-detail.md` - build `apps/web/src/lib/reading-position-clear.ts`, `apps/web/src/lib/reading-position.ts`, `packages/core/src/pages/compact-scope.ts`
- `59-devices-and-sessions.md` - build `packages/core/src/auth/device-policy.ts`, `packages/core/src/auth/end-session.ts`, `packages/core/src/auth/new-device.ts`
- `96-favorites-recents-pins-sections-detail.md` - build `packages/core/src/favorites/add.ts`, `packages/core/src/favorites/order.ts`, `packages/core/src/pins/moves.ts`
- `79-create-detail-period-slug-source-limits.md` - build `packages/core/src/pages/aliases.ts`, `packages/core/src/pages/duplicate-hint.ts`, `packages/core/src/pages/limit-states.ts`
- `55-moving-pages-between-spaces.md` - build `packages/core/src/pages/move-limits.ts`, `packages/core/src/pages/move-links.ts`, `packages/core/src/pages/move-perms.ts`
- `60-error-states-share-publish.md` - build `packages/core/src/permissions/deny.ts`, `packages/core/src/permissions/effective.ts`, `packages/core/src/permissions/groups.ts`
- `99-publish-address-exposure-private-blocks-preview-detail.md` - build `packages/core/src/publish/address.ts`, `packages/core/src/publish/exposure.ts`, `packages/core/src/publish/indexing.ts`
- `101-help-overlay-navigation-platform-shortcut-accessibility-detail.md` - build `packages/core/src/shortcuts/registry.ts`
- `52-text-snippets.md` - build `packages/core/src/snippets/io.ts`, `packages/core/src/snippets/model.ts`, `packages/core/src/snippets/shared.ts`

**Unwired (1).** The module exists and nothing reaches it: the work is a caller, a route or a button.

- `64-error-states-tabs-lock-session-navigation-export.md` - exists, unreached: `apps/web/app/not-found.tsx`

**Unproven (24).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/db/src/schema.ts` - 8 pages: `102`, `103`, `104`, `105`, `106`, `107`, `108`, `109`
- write a test naming `apps/web/src/components/AppShell.tsx` - 2 pages: `17`, `19`
- `09-rtl-and-accessibility-index.md` - needs a test naming `apps/web/app/layout.tsx`
- `18-publish-page-to-web.md` - needs a test naming `apps/web/app/p/[token]/page.tsx`
- `22-page-version-history-surface.md` - needs a test naming `apps/web/src/components/history/VersionList.tsx`
- `36-related-pages-and-page-relations.md` - needs a test naming `apps/web/src/components/pages/RelatedPanel.tsx`
- `84-palette-recents-scope-performance-a11y-detail.md` - needs a test naming `apps/web/src/lib/recent-searches.ts`
- `61-error-states-offline-backup-history.md` - needs a test naming `packages/core/src/history/retention.ts`
- `39-page-change-digest.md` - needs a test naming `packages/core/src/pages/change-count.ts`
- `26-page-insights-and-activity.md` - needs a test naming `packages/core/src/pages/counts.ts`
- `78-error-states-create-entry-untitled-drafts-daily.md` - needs a test naming `packages/core/src/pages/daily.ts`
- `35-page-status-and-review-workflow.md` - needs a test naming `packages/core/src/pages/freshness.ts`
- `50-stale-page-reviews.md` - needs a test naming `packages/core/src/pages/review.ts`
- `58-slugs-and-redirects.md` - needs a test naming `packages/core/src/pages/slug.ts`
- `56-workspace-deletion.md` - needs a test naming `packages/core/src/workspace/delete.ts`
- `48-invites-and-joining.md` - needs a test naming `packages/core/src/workspace/domain-join.ts`

**Unspecified (2).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 25-platform-specific

304 pages: 71 reachable, 64 unproven, 4 unwired, 2 absent, 163 unspecified. **70 unfinished.**

**Absent (2).** The page names a module that does not exist, so the work is to build it.

- `305-docs-b.md` - build `apps/web/package.js`
- `169-server-telemetry.md` - build `apps/web/src/lib/host-guard.ts`

**Unwired (4).** The module exists and nothing reaches it: the work is a caller, a route or a button.

- `11-storage-locations.md` - exists, unreached: `apps/web/src/platform/storage.ts`
- `177-scripts-build.md` - exists, unreached: `apps/web/src/platform/shims/sqlite-wasm.ts`
- `302-ui-suite-b.md` - exists, unreached: `apps/web/proxy.ts`
- `36-web-storage-limits.md` - exists, unreached: `apps/web/src/platform/storage.ts`

**Unproven (64).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `apps/web/src/platform/permissions.ts` - 3 pages: `04`, `09`, `100`
- write a test naming `packages/core/src/update/index.ts` - 2 pages: `103`, `176`
- `209-infra-config.md` - needs a test naming `apps/web/app/global-error.tsx`
- `297-db-second-c.md` - needs a test naming `apps/web/app/not-found.tsx`
- `101-tauri-target-build-aliases.md` - needs a test naming `apps/web/next.config.ts`
- `300-components-d.md` - needs a test naming `apps/web/src/components/AnalogicalTransferStudio.tsx`
- `201-web-components-p.md` - needs a test naming `apps/web/src/components/AnchoredInstructionStudio.tsx`
- `194-web-studios-k.md` - needs a test naming `apps/web/src/components/ArgumentationStudio.tsx`
- `207-web-studios-q.md` - needs a test naming `apps/web/src/components/AudioCommuteStudio.tsx`
- `195-web-components-l.md` - needs a test naming `apps/web/src/components/CircadianAlertnessStudio.tsx`
- `200-web-components-o.md` - needs a test naming `apps/web/src/components/CognitiveApprenticeshipStudio.tsx`
- `193-web-studios-j.md` - needs a test naming `apps/web/src/components/CognitiveFlexibilityStudio.tsx`
- `206-web-studios-p.md` - needs a test naming `apps/web/src/components/CognitiveLoadStudio.tsx`
- `198-web-components-m.md` - needs a test naming `apps/web/src/components/CommandPalette.tsx`
- `205-web-studios-o.md` - needs a test naming `apps/web/src/components/ConstellationStudio.tsx`
- `196-web-studios-m.md` - needs a test naming `apps/web/src/components/CounterfactualStudio.tsx`
- `199-web-components-n.md` - needs a test naming `apps/web/src/components/ImplementationIntentionsStudio.tsx`
- `197-web-studios-n.md` - needs a test naming `apps/web/src/components/InquiryStudio.tsx`
- `204-web-components-q.md` - needs a test naming `apps/web/src/components/MaxFocusDisclosures.tsx`
- `274-comps-c-hub-a.md` - needs a test naming `apps/web/src/components/Providers.tsx`
- `275-hub-b.md` - needs a test naming `apps/web/src/components/SelfExplanationStudio.tsx`
- `202-page-ui-kit-a.md` - needs a test naming `apps/web/src/components/ui/accordion.tsx`
- `203-page-ui-kit-b.md` - needs a test naming `apps/web/src/components/ui/alert-dialog.tsx`
- `280-lib-hooks-b.md` - needs a test naming `apps/web/src/components/ui/tooltip.tsx`
- `116-tracked-title-shims-hub-worker.md` - needs a test naming `apps/web/src/hub/protocol.ts`
- `262-web-lib-tail-3d-a.md` - needs a test naming `apps/web/src/lib/three/ArenaSceneManager.ts`
- `263-3d-scenes-b.md` - needs a test naming `apps/web/src/lib/three/LowPolyTerrain.ts`
- `115-app-hooks-timer-errors-windowing.md` - needs a test naming `apps/web/src/lib/use-api-error.ts`
- `225-world-verify-ai-subroutes.md` - needs a test naming `apps/web/src/server/handlers/ai/chat/sessions/route.ts`
- `221-api-handlers-w.md` - needs a test naming `apps/web/src/server/handlers/ai/generate/route.ts`
- `208-core-engines-b.md` - needs a test naming `apps/web/src/server/handlers/backup/bounded-json.ts`
- `227-cognitive-subroutes-b.md` - needs a test naming `apps/web/src/server/handlers/cognitive/gkt/route.ts`
- `229-decks-focus-routes.md` - needs a test naming `apps/web/src/server/handlers/decks/doctor/route.ts`
- `230-max-focus-a.md` - needs a test naming `apps/web/src/server/handlers/focus/allowlists/[id]/route.ts`
- `231-max-focus-b-games.md` - needs a test naming `apps/web/src/server/handlers/focus/max/extend/route.ts`
- `215-api-handlers-k.md` - needs a test naming `apps/web/src/server/handlers/insights/route.ts`
- `216-api-handlers-l.md` - needs a test naming `apps/web/src/server/handlers/mindmaps/[id]/route.ts`
- `217-api-handlers-p.md` - needs a test naming `apps/web/src/server/handlers/retention-planner/route.ts`
- `219-api-handlers-r.md` - needs a test naming `apps/web/src/server/handlers/spatial/palace-3d/route.ts`
- `220-api-handlers-v.md` - needs a test naming `apps/web/src/server/handlers/timeline/route.ts`
- `298-ui-primitives-a.md` - needs a test naming `apps/web/src/ui/AccessibleFlashcard.tsx`
- `190-web-ui-hud-d.md` - needs a test naming `apps/web/src/ui/Bento.tsx`
- `187-web-ui-hud-a.md` - needs a test naming `apps/web/src/ui/Button.tsx`
- `189-web-ui-hud-c.md` - needs a test naming `apps/web/src/ui/CognitiveApprenticeshipHUD.tsx`
- `192-web-ui-hud-f.md` - needs a test naming `apps/web/src/ui/CognitiveLoadMeter.tsx`
- `188-web-ui-hud-b.md` - needs a test naming `apps/web/src/ui/ComplexProblemSolvingHUD.tsx`
- `191-web-ui-hud-e.md` - needs a test naming `apps/web/src/ui/CounterfactualHUD.tsx`
- `299-ui-primitives-b.md` - needs a test naming `apps/web/src/ui/KeyboardNavGroup.tsx`
- `171-native-update-ai-adapters.md` - needs a test naming `packages/ai-adapters/src/custom-endpoint.ts`
- `292-core-second-a.md` - needs a test naming `packages/core/src/a11y/wcag.ts`
- `240-core-modules-c.md` - needs a test naming `packages/core/src/arena/index.ts`
- `242-core-modules-h.md` - needs a test naming `packages/core/src/embeddings/index.ts`
- `294-core-second-c.md` - needs a test naming `packages/core/src/interference/evidence.ts`
- `249-core-modules-u.md` - needs a test naming `packages/core/src/reciprocal-teaching/index.ts`
- `295-db-second-a.md` - needs a test naming `packages/db/src/driver/sqlite-wasm-drizzle.ts`
- `126-web-test-server-guardrails.md` - needs a test naming `packages/db/src/limits.ts`
- `296-db-second-b.md` - needs a test naming `packages/db/src/migrations/029-prototype-exemplar.ts`
- `253-db-repos-f.md` - needs a test naming `packages/db/src/repos/habits.ts`
- `255-db-repos-h.md` - needs a test naming `packages/db/src/repos/learning.ts`
- `257-db-repos-m.md` - needs a test naming `packages/db/src/repos/social.ts`
- `258-db-repos-n.md` - needs a test naming `packages/db/src/repos/tasks-rollups.ts`

**Unspecified (163).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 14-forms-sites-automations

131 pages: 14 reachable, 37 unproven, 0 unwired, 32 absent, 48 unspecified. **69 unfinished.**

**Absent (32).** The page names a module that does not exist, so the work is to build it.

- build `packages/core/src/forms/submit.ts` - 3 pages: `77`, `78`, `81`
- build `packages/core/src/forms/editor.ts` - 2 pages: `87`, `92`
- `67-duplicating-a-question.md` - build `apps/web/src/components/forms/FieldEditor.tsx`, `packages/core/src/forms/duplicate-field.ts`
- `37-an-approval-step-for-responses.md` - build `packages/core/src/forms/approval.ts`
- `59-text-and-image-blocks-between-questions.md` - build `packages/core/src/forms/blocks.ts`
- `56-a-daily-digest-of-responses.md` - build `packages/core/src/forms/digest.ts`
- `53-an-other-option-with-free-text.md` - build `packages/core/src/forms/fields/choice-other.ts`
- `54-an-image-choice-field.md` - build `packages/core/src/forms/fields/image-choice.ts`
- `49-a-location-field.md` - build `packages/core/src/forms/fields/location.ts`
- `60-a-matrix-question.md` - build `packages/core/src/forms/fields/matrix.ts`
- `48-a-ranking-question-field.md` - build `packages/core/src/forms/fields/ranking.ts`
- `61-a-signature-field.md` - build `packages/core/src/forms/fields/signature.ts`
- `34-kiosk-mode-for-in-person-responses.md` - build `packages/core/src/forms/kiosk.ts`
- `46-a-live-results-page-for-a-form.md` - build `packages/core/src/forms/live-results.ts`
- `52-a-respondents-submission-lookup.md` - build `packages/core/src/forms/lookup.ts`
- `44-form-ownership-and-moving-a-form.md` - build `packages/core/src/forms/ownership.ts`
- `38-paginating-a-long-form.md` - build `packages/core/src/forms/pagination.ts`
- `55-answer-piping-into-later-questions.md` - build `packages/core/src/forms/piping.ts`
- `39-printing-a-blank-form.md` - build `packages/core/src/forms/print-blank.ts`
- `36-searching-responses.md` - build `packages/core/src/forms/response-search.ts`
- `33-a-scored-form-with-an-answer-key.md` - build `packages/core/src/forms/scoring.ts`
- `57-syncing-responses-to-a-spreadsheet.md` - build `packages/core/src/forms/sheets-sync.ts`
- `35-a-time-slot-field.md` - build `packages/core/src/forms/time-slot.ts`
- `43-a-file-upload-field.md` - build `packages/core/src/forms/upload-field.ts`
- `42-backing-up-a-published-site.md` - build `packages/core/src/sites/backup.ts`
- `47-a-sites-public-changelog-page.md` - build `packages/core/src/sites/changelog.ts`
- `41-draft-pages-and-unpublished-changes.md` - build `packages/core/src/sites/drafts.ts`
- `45-an-rss-feed-for-a-published-site.md` - build `packages/core/src/sites/feed.ts`
- `40-finding-broken-links-on-a-site.md` - build `packages/core/src/sites/link-check.ts`

**Unproven (37).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/db/src/schema.ts` - 14 pages: `16`, `18`, `21`, `22`, `24`, `25`, `26`, `27`, `28`, `29`, `30`, `31`, `32`, `133`
- write a test naming `packages/core/src/forms/fields.ts` - 11 pages: `62`, `63`, `64`, `65`, `66`, `68`, `69`, `70`, `71`, `72`, `79`
- write a test naming `apps/web/next.config.ts` - 6 pages: `10`, `11`, `15`, `17`, `19`, `23`
- `08-cli-mcp-and-plugin-surface.md` - needs a test naming `apps/web/src/lib/plugins.ts`
- `13-sandbox-and-test-mode.md` - needs a test naming `packages/core/src/ai/settings.ts`
- `102-members-subscribing-to-a-forms-notifications.md` - needs a test naming `packages/core/src/forms/notify.ts`
- `130-the-index-page-of-a-workspaces-public-sites.md` - needs a test naming `packages/core/src/share-channels/engine.ts`
- `134-a-site-exported-as-static-files.md` - needs a test naming `packages/core/src/share-channels/publish.ts`
- `20-webhook-management-surfaces.md` - needs a test naming `packages/core/src/webhooks/manage.ts`

**Unspecified (48).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 06-page-designer

411 pages: 264 reachable, 63 unproven, 2 unwired, 0 absent, 82 unspecified. **65 unfinished.**

**Unwired (2).** The module exists and nothing reaches it: the work is a caller, a route or a button.

- `123-a-page-open-when-the-app-closed.md` - exists, unreached: `apps/web/app/layout.tsx`
- `132-the-back-button-on-a-page.md` - exists, unreached: `apps/web/app/layout.tsx`

**Unproven (63).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `apps/web/src/components/dashboard/widgets.tsx` - 23 pages: `01`, `19`, `24`, `25`, `26`, `27`, `28`, `29`, `30`, `31`, `32`, `33`, `34`, `35`, `36`, `37`, `38`, `39`, `43`, `98`, `120`, `402`, `404`
- write a test naming `packages/core/src/design-tokens/index.ts` - 14 pages: `15`, `92`, `93`, `121`, `122`, `124`, `131`, `133`, `289`, `303`, `310`, `320`, `327`, `391`
- write a test naming `apps/web/app/page.tsx` - 4 pages: `13`, `16`, `410`, `411`
- write a test naming `packages/db/src/repos/images.ts` - 4 pages: `243`, `262`, `355`, `361`
- write a test naming `apps/web/src/lib/plugins.ts` - 3 pages: `42`, `53`, `99`
- write a test naming `apps/web/src/lib/shortcut-overrides.ts` - 3 pages: `79`, `114`, `153`
- write a test naming `apps/web/src/lib/query-keys.ts` - 2 pages: `228`, `232`
- `394-the-board-page-connect-switch-and-zoom.md` - needs a test naming `apps/web/app/canvas/page.tsx`
- `398-the-constellation-studio-canvas-and-its-demo-stars.md` - needs a test naming `apps/web/app/constellation/page.tsx`
- `396-the-mind-map-studio-editing-and-export.md` - needs a test naming `apps/web/app/mindmap/page.tsx`
- `395-the-ink-pad-drawing-surface.md` - needs a test naming `apps/web/app/review/page.tsx`
- `397-the-dual-coding-sketch-studio-and-the-card-it-saves.md` - needs a test naming `apps/web/src/components/DualCodingCanvasStudio.tsx`
- `409-the-timer-widget-a-ring-that-measures-breaks-against-the-focus-length-and-fixed-quick-starts.md` - needs a test naming `apps/web/src/components/TimerChip.tsx`
- `116-moving-a-block-with-the-arrow-keys.md` - needs a test naming `apps/web/src/components/tasks/TaskRow.tsx`
- `17-page-language-settings.md` - needs a test naming `apps/web/src/lib/speech.ts`
- `390-the-roving-focus-state-for-a-block-list.md` - needs a test naming `packages/core/src/a11y/wcag.ts`
- `20-block-permissions.md` - needs a test naming `packages/core/src/online/index.ts`

**Unspecified (82).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 05-linking-knowledge

93 pages: 32 reachable, 18 unproven, 0 unwired, 41 absent, 2 unspecified. **59 unfinished.**

**Absent (41).** The page names a module that does not exist, so the work is to build it.

- `25-embed-providers-and-safety.md` - build `apps/web/src/app/api/bookmarks/fetch/route.ts`, `apps/web/src/components/embeds/EmbedFrame.tsx`, `apps/web/src/components/embeds/EmbedPlaceholder.tsx`
- `84-mirror-plugins-board-selection-snapping-detail.md` - build `apps/web/src/components/board/align.ts`, `apps/web/src/components/board/selection-state.ts`, `apps/web/src/components/board/selection.ts`
- `20-whiteboard-collaboration-surface.md` - build `apps/web/src/components/canvas/BoardComments.tsx`, `apps/web/src/components/canvas/BoardRole.tsx`, `apps/web/src/components/canvas/Presence.tsx`
- `62-error-states-canvas-format-outline-layout-curriculum.md` - build `apps/web/src/components/canvas/BoardSearch.tsx`, `apps/web/src/components/canvas/Outline.tsx`, `apps/web/src/components/knowledge/graph-sim.ts`
- `75-error-states-layers-presence-slide-deck-presets.md` - build `apps/web/src/components/canvas/Follow.tsx`, `apps/web/src/components/canvas/LayersPanel.tsx`, `apps/web/src/lib/presence.ts`
- `19-canvas-presentation-mode.md` - build `apps/web/src/components/canvas/Frames.tsx`, `apps/web/src/components/canvas/PresentMode.tsx`, `apps/web/src/components/canvas/PresenterView.tsx`
- `74-error-states-recognition-connectors-text-eraser.md` - build `apps/web/src/components/canvas/FreeText.tsx`, `apps/web/src/components/canvas/Lasso.tsx`, `apps/web/src/components/canvas/RecognizeChip.tsx`
- `65-error-states-canvas-cards-links-files-presentation.md` - build `apps/web/src/components/canvas/ImageNode.tsx`, `apps/web/src/components/canvas/LinkNode.tsx`, `apps/web/src/components/canvas/PageCard.tsx`
- `54-canvas-to-notes.md` - build `apps/web/src/components/canvas/LinkCard.tsx`, `packages/core/src/knowledge/card-convert-bulk.ts`, `packages/core/src/knowledge/card-convert.ts`
- `73-error-states-pen-shapes-sticky-notes.md` - build `apps/web/src/components/canvas/PenTool.tsx`, `apps/web/src/components/canvas/ShapeStyle.tsx`, `packages/core/src/canvas/shape.ts`
- `45-canvas-alignment-and-layers.md` - build `apps/web/src/components/canvas/align.ts`, `apps/web/src/components/canvas/guides.ts`, `apps/web/src/components/canvas/layers.ts`
- `59-error-states-groups-undo-orphans-edges.md` - build `apps/web/src/components/canvas/edge-geometry.ts`, `apps/web/src/components/canvas/edge-label.ts`, `apps/web/src/components/canvas/group-move.ts`
- `61-error-states-embed-cycles-graph-filters-list-keyboard.md` - build `apps/web/src/components/canvas/focus-order.ts`, `apps/web/src/components/canvas/keyboard.ts`, `apps/web/src/components/knowledge/FilterStates.tsx`
- `66-error-states-board-export-templates-limits-permissions.md` - build `apps/web/src/components/canvas/lod.ts`, `apps/web/src/lib/export-worker.ts`, `packages/core/src/canvas/export-policy.ts`
- `33-link-based-card-generation.md` - build `apps/web/src/components/cards/Candidates.tsx`, `apps/web/src/components/cards/NeighborhoodQuiz.tsx`, `packages/core/src/links/card-staleness.ts`
- `27-links-and-sharing-rules.md` - build `apps/web/src/components/editor/AudienceWarning.tsx`, `packages/core/src/knowledge-graph/access.ts`, `packages/core/src/links/backlink-access.ts`
- `31-cross-workspace-links.md` - build `apps/web/src/components/editor/CrossLinkChip.tsx`, `packages/core/src/knowledge-graph/cross-workspace.ts`, `packages/core/src/links/cross-access.ts`
- `72-error-states-embed-editing-export-accessibility.md` - build `apps/web/src/components/embeds/EmbedFrame.tsx`, `apps/web/src/components/embeds/embed-rtl.ts`, `apps/web/src/lib/embed-drop.ts`
- `71-error-states-media-embeds-view-embeds-embed-permissions.md` - build `apps/web/src/components/embeds/MediaEmbed.tsx`, `apps/web/src/components/embeds/PdfEmbed.tsx`, `apps/web/src/components/embeds/SurfaceEmbed.tsx`
- `30-glossary-and-term-links.md` - build `apps/web/src/components/glossary/EntryEditor.tsx`, `apps/web/src/components/glossary/Index.tsx`, `apps/web/src/components/glossary/MakeCards.tsx`
- `21-ink-recognition-and-conversion.md` - build `apps/web/src/components/ink/Review.tsx`, `apps/web/src/components/settings/InkLanguages.tsx`, `apps/web/src/components/settings/PenSettings.tsx`
- `76-error-states-svg-import-stylus-analytics-health.md` - build `apps/web/src/components/knowledge/AnalyticsReport.tsx`, `apps/web/src/components/knowledge/HealthReport.tsx`, `apps/web/src/lib/palm-rejection.ts`
- `69-error-states-mindmap-layout-constellation-diagnosis-spaces.md` - build `apps/web/src/components/knowledge/Constellation.tsx`, `apps/web/src/components/knowledge/StudioStart.tsx`, `apps/web/src/components/mindmap/Pins.tsx`
- `68-error-states-course-map-graph-states-outline-cards.md` - build `apps/web/src/components/knowledge/CourseMap.tsx`, `apps/web/src/components/knowledge/GraphStates.tsx`, `apps/web/src/lib/graph-cache.ts`
- `70-error-states-assessment-fringe-audit-kst-decks.md` - build `apps/web/src/components/knowledge/Fringe.tsx`, `packages/core/src/knowledge-space/audit.ts`, `packages/core/src/knowledge-space/deck-generate.ts`
- `63-error-states-graph-groups-display-local-timelapse-views.md` - build `apps/web/src/components/knowledge/GraphDisplay.tsx`, `apps/web/src/components/knowledge/GroupLegend.tsx`, `apps/web/src/components/knowledge/LocalGraphBlock.tsx`
- `53-graph-export.md` - build `apps/web/src/components/knowledge/GraphExport.tsx`, `packages/core/src/knowledge-graph/export-filter.ts`, `packages/core/src/knowledge-graph/export-limits.ts`
- `77-error-states-suggestions-mentions-exclusions.md` - build `apps/web/src/components/knowledge/MentionList.tsx`, `packages/core/src/links/accept-batch.ts`, `packages/core/src/links/accept.ts`
- `78-error-states-analytics-limits-export-a11y-link-types.md` - build `apps/web/src/components/knowledge/a11y.ts`, `apps/web/src/components/knowledge/bidi.ts`, `packages/core/src/links/compute-budget.ts`
- `81-error-states-retire-query-a11y-whiteboard.md` - build `apps/web/src/components/knowledge/link-a11y.ts`, `apps/web/src/components/knowledge/link-labels.ts`, `apps/web/src/components/whiteboard/keyboard.ts`
- `15-aliases-and-rename-refactoring.md` - build `apps/web/src/components/links/BrokenLinks.tsx`, `apps/web/src/components/pages/Aliases.tsx`, `apps/web/src/components/settings/TitlePolicy.tsx`
- `24-mindmap-templates-and-export.md` - build `apps/web/src/components/mindmap/BranchStyle.tsx`, `apps/web/src/components/mindmap/Fold.tsx`, `apps/web/src/components/mindmap/MindMap.tsx`
- `82-error-states-curriculum-bridge-space-limits-studio-a11y.md` - build `apps/web/src/components/studio/a11y-alternatives.ts`, `apps/web/src/components/studio/announce.ts`, `apps/web/src/components/studio/rtl.ts`
- `32-tag-and-graph-bridges.md` - build `apps/web/src/components/tags/TagPage.tsx`, `packages/core/src/knowledge-graph/tag-groups.ts`, `packages/core/src/knowledge-graph/tag-nodes.ts`
- `60-error-states-graph-data-contract.md` - build `apps/web/src/lib/graph-fresh.ts`, `packages/core/src/knowledge-graph/cap.ts`, `packages/core/src/knowledge-graph/edge-validate.ts`
- `35-link-round-trip-in-export-and-import.md` - build `packages/core/src/export/file-names.ts`, `packages/core/src/export/json-links.ts`, `packages/core/src/export/link-forms.ts`
- `83-frontmatter-daily-view-import-detail.md` - build `packages/core/src/import/vault-job.ts`, `packages/core/src/import/vault-links.ts`, `packages/core/src/knowledge/daily-key.ts`
- `56-cross-space-links.md` - build `packages/core/src/knowledge-graph/spaces.ts`, `packages/core/src/knowledge/audience.ts`, `packages/core/src/knowledge/publish-links.ts`
- `48-attachment-links.md` - build `packages/core/src/knowledge/attachment-export.ts`, `packages/core/src/knowledge/attachment-refs.ts`, `packages/core/src/knowledge/file-delete.ts`
- `80-error-states-display-unresolved-repair-counts.md` - build `packages/core/src/links/alias-audit.ts`, `packages/core/src/links/block-counts.ts`, `packages/core/src/links/count-setting.ts`
- `79-error-states-context-relations-block-heading-links.md` - build `packages/core/src/links/block-copy.ts`, `packages/core/src/links/block-open.ts`, `packages/core/src/links/context-export.ts`

**Unproven (18).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/db/src/schema.ts` - 5 pages: `16`, `18`, `58`, `88`, `89`
- write a test naming `packages/core/src/knowledge-graph/traversal.ts` - 4 pages: `26`, `85`, `86`, `87`
- write a test naming `apps/web/app/canvas/page.tsx` - 2 pages: `05`, `11`
- `03-graph-view.md` - needs a test naming `apps/web/app/graph/page.tsx`
- `46-canvas-navigation.md` - needs a test naming `apps/web/src/components/canvas/Minimap.tsx`
- `64-error-states-backlinks-preview-rename-text-nodes.md` - needs a test naming `apps/web/src/lib/preview-cache.ts`
- `08-rtl-and-accessibility-index.md` - needs a test naming `apps/web/src/ui/InkPad.tsx`
- `39-manual-collections.md` - needs a test naming `packages/core/src/knowledge/collection-access.ts`
- `29-citations-and-bibliography-links.md` - needs a test naming `packages/core/src/links/citation-grammar.ts`
- `14-wiki-link-syntax-and-autocomplete.md` - needs a test naming `packages/core/src/types.ts`

**Unspecified (2).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 10-learning-integration

111 pages: 34 reachable, 34 unproven, 0 unwired, 19 absent, 24 unspecified. **53 unfinished.**

**Absent (19).** The page names a module that does not exist, so the work is to build it.

- build `packages/core/src/decks.ts` - 2 pages: `77`, `80`
- `58-a-duplicate-warning-when-saving-a-card.md` - build `packages/core/src/cards/duplicate-check.ts`, `packages/core/src/db.ts`
- `74-merging-two-cards.md` - build `packages/core/src/cards/merge.ts`
- `53-a-mnemonic-on-a-card.md` - build `packages/core/src/cards/mnemonic.ts`
- `44-moving-and-copying-cards-between-decks.md` - build `packages/core/src/cards/move.ts`
- `49-resetting-progress.md` - build `packages/core/src/cards/reset.ts`
- `46-retiring-a-card.md` - build `packages/core/src/cards/retire.ts`
- `51-setting-a-cards-due-date-by-hand.md` - build `packages/core/src/cards/set-due.ts`
- `65-quick-adding-a-card.md` - build `packages/core/src/db.ts`
- `55-freezing-new-cards-in-a-deck.md` - build `packages/core/src/db.ts`, `packages/core/src/decks/freeze.ts`
- `66-splitting-a-deck.md` - build `packages/core/src/db.ts`, `packages/core/src/decks/split.ts`
- `76-suspending-a-whole-deck.md` - build `packages/core/src/decks.ts`, `packages/core/src/scheduler.ts`
- `45-duplicating-a-deck.md` - build `packages/core/src/decks/duplicate.ts`
- `67-a-decks-last-studied-day.md` - build `packages/core/src/decks/last-studied.ts`
- `64-a-session-over-several-decks.md` - build `packages/core/src/review/deck-selection.ts`
- `50-the-session-end-summary.md` - build `packages/core/src/review/summary.ts`
- `79-a-daily-time-goal.md` - build `packages/core/src/stats.ts`
- `75-suspending-a-whole-tag.md` - build `packages/core/src/tags/suspension.ts`

**Unproven (34).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/db/src/schema.ts` - 24 pages: `20`, `22`, `28`, `30`, `31`, `32`, `33`, `34`, `37`, `38`, `39`, `41`, `42`, `68`, `69`, `86`, `88`, `89`, `90`, `91`, `96`, `100`, `103`, `106`
- write a test naming `packages/core/src/decks/change-log.ts` - 2 pages: `52`, `59`
- `29-flagging-a-card-during-review.md` - needs a test naming `apps/web/app/exam-sim/page.tsx`
- `93-keyboard-control-of-a-review-session.md` - needs a test naming `apps/web/app/review/page.tsx`
- `43-recording-audio-onto-a-card.md` - needs a test naming `packages/core/src/audio.ts`
- `23-importing-from-other-apps.md` - needs a test naming `packages/core/src/curriculum/authoring/sanitize.ts`
- `16-explanation-and-representation.md` - needs a test naming `packages/core/src/dualcoding/index.ts`
- `24-plan-adherence.md` - needs a test naming `packages/core/src/exam-prep/model.ts`
- `26-hints-and-worked-examples.md` - needs a test naming `packages/core/src/free-recall/index.ts`
- `11-practice-exercises-and-grading.md` - needs a test naming `packages/core/src/practice/catalog.ts`

**Unspecified (24).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 21-social-groups-tutoring

63 pages: 16 reachable, 44 unproven, 0 unwired, 0 absent, 3 unspecified. **44 unfinished.**

**Unproven (44).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/db/src/repos/leagues.ts` - 11 pages: `47`, `48`, `49`, `50`, `51`, `52`, `53`, `54`, `55`, `56`, `57`
- write a test naming `packages/core/src/guilds/index.ts` - 5 pages: `09`, `12`, `20`, `28`, `29`
- write a test naming `apps/web/src/components/ShareChannelsPanel.tsx` - 4 pages: `46`, `58`, `59`, `60`
- write a test naming `packages/core/src/collaborative/content.ts` - 2 pages: `45`, `61`
- `03-rooms-library-peer-instruction.md` - needs a test naming `apps/web/app/online/page.tsx`
- `33-the-arena-nemesis-cards.md` - needs a test naming `packages/core/src/arena/nemesis.ts`
- `34-the-arena-practice-rank.md` - needs a test naming `packages/core/src/arena/progression.ts`
- `24-sharing-an-arena-run.md` - needs a test naming `packages/core/src/arena/share.ts`
- `23-speaking-and-listening.md` - needs a test naming `packages/core/src/audio/index.ts`
- `35-boss-battle-turns.md` - needs a test naming `packages/core/src/boss/index.ts`
- `10-study-buddies-and-peer-check.md` - needs a test naming `packages/core/src/buddies/pairing.ts`
- `37-collaborative-discourse-studio.md` - needs a test naming `packages/core/src/collaborative/collaborative-engine.ts`
- `14-community-events-and-challenges.md` - needs a test naming `packages/core/src/community/items.ts`
- `32-league-achievements.md` - needs a test naming `packages/core/src/leagues/achievements.ts`
- `27-league-members-and-duels.md` - needs a test naming `packages/core/src/leagues/authority.ts`
- `36-league-command-arguments.md` - needs a test naming `packages/core/src/leagues/mutation-args.ts`
- `30-the-league-flush-engine.md` - needs a test naming `packages/core/src/leagues/remote-client.ts`
- `31-the-remote-roster.md` - needs a test naming `packages/core/src/leagues/remote-roster.ts`
- `25-league-sync-queue.md` - needs a test naming `packages/core/src/leagues/sync-queue.ts`
- `06-profiles-and-privacy.md` - needs a test naming `packages/core/src/online/index.ts`
- `62-peer-instruction-suites-and-metrics.md` - needs a test naming `packages/core/src/peer-instruction/conceptest-engine.ts`
- `40-channel-manifest-analytics.md` - needs a test naming `packages/core/src/share-channels/analytics.ts`
- `42-channel-collections.md` - needs a test naming `packages/core/src/share-channels/collections.ts`
- `26-share-channels.md` - needs a test naming `packages/core/src/share-channels/engine.ts`
- `39-channel-import-mapping.md` - needs a test naming `packages/core/src/share-channels/import.ts`
- `41-channel-proposals.md` - needs a test naming `packages/core/src/share-channels/proposals.ts`

**Unspecified (3).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 16-mobile-native-accessibility

117 pages: 77 reachable, 17 unproven, 1 unwired, 20 absent, 2 unspecified. **38 unfinished.**

**Absent (20).** The page names a module that does not exist, so the work is to build it.

- `09-accessibility-testing-and-audit.md` - build `apps/web/app/dev/a11y/page.tsx`, `apps/web/app/dev/gallery/page.tsx`, `apps/web/tests/a11y-exceptions.ts`
- `13-native-file-handling.md` - build `apps/web/src/platform/drag.ts`, `apps/web/src/platform/save.ts`, `packages/core/src/files/errors.ts`
- `21-voice-control-and-screen-reader-support.md` - build `packages/core/src/a11y/announce.ts`, `packages/core/src/a11y/dictation.ts`, `packages/core/src/a11y/forms.ts`
- `25-conformance-statement-and-regression.md` - build `packages/core/src/a11y/authoring.ts`, `packages/core/src/a11y/ci.ts`, `packages/core/src/a11y/color.ts`
- `20-keyboard-switch-and-pointer-alternatives.md` - build `packages/core/src/a11y/chords.ts`, `packages/core/src/a11y/drag.ts`, `packages/core/src/a11y/dwell.ts`
- `58-alt-text-and-descriptions.md` - build `packages/core/src/alt/charts.ts`, `packages/core/src/alt/export.ts`, `packages/core/src/alt/ink.ts`
- `64-color-blindness-and-visual-modes.md` - build `packages/core/src/colorvision/checker.ts`, `packages/core/src/colorvision/dyslexia.ts`, `packages/core/src/colorvision/forced.ts`
- `34-diagnostics-and-logs.md` - build `packages/core/src/diag/cache.ts`, `packages/core/src/diag/codes.ts`, `packages/core/src/diag/log.ts`
- `37-glance-surfaces-and-wearables.md` - build `packages/core/src/glance/evidence.ts`, `packages/core/src/glance/lock-screen.ts`, `packages/core/src/glance/minimize.ts`
- `62-global-shortcuts-and-voice.md` - build `packages/core/src/global/actions.ts`, `packages/core/src/global/compat.ts`, `packages/core/src/global/hotkey.ts`
- `48-guidance-tutorials-and-help.md` - build `packages/core/src/guide/a11y-onboarding.ts`, `packages/core/src/guide/help-center.ts`, `packages/core/src/guide/hints.ts`
- `41-keyboards-ime-and-text-input.md` - build `packages/core/src/input/dnd.ts`, `packages/core/src/input/emoji.ts`, `packages/core/src/input/ime.ts`
- `60-terminology-and-plain-language.md` - build `packages/core/src/language/errors.ts`, `packages/core/src/language/formats.ts`, `packages/core/src/language/glossary.ts`
- `22-tablet-foldable-and-multiwindow-layout.md` - build `packages/core/src/layout/evidence.ts`, `packages/core/src/layout/input-mix.ts`, `packages/core/src/layout/multiwindow.ts`
- `47-camera-microphone-and-media-devices.md` - build `packages/core/src/media/camera-aids.ts`, `packages/core/src/media/denied.ts`, `packages/core/src/media/devices.ts`
- `38-navigation-chrome-and-home.md` - build `packages/core/src/nav/context-menus.ts`, `packages/core/src/nav/evidence.ts`, `packages/core/src/nav/home.ts`
- `65-regional-formats-and-calendars.md` - build `packages/core/src/regional/bidi.ts`, `packages/core/src/regional/hijri.ts`, `packages/core/src/regional/locale.ts`
- `35-release-readiness-and-rollout.md` - build `packages/core/src/release/backup.ts`, `packages/core/src/release/compat.ts`, `packages/core/src/release/dogfood.ts`
- `44-release-notes-and-change-communication.md` - build `packages/core/src/release/breaking.ts`, `packages/core/src/release/changelog.ts`, `packages/core/src/release/comm-a11y.ts`
- `31-theme-color-and-typography.md` - build `packages/core/src/theme/accents.ts`, `packages/core/src/theme/doc-dark.ts`, `packages/core/src/theme/icons.ts`

**Unwired (1).** The module exists and nothing reaches it: the work is a caller, a route or a button.

- `45-web-app-install-and-offline.md` - exists, unreached: `apps/web/public/sw.js`

**Unproven (17).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `apps/web/src/components/CommandPalette.tsx` - 2 pages: `14`, `84`
- write a test naming `packages/core/src/a11y/wcag.ts` - 2 pages: `49`, `56`
- `97-adaptive-exam-engine.md` - needs a test naming `apps/web/app/exam-sim/page.tsx`
- `88-flow-readiness-panel.md` - needs a test naming `apps/web/app/focus/page.tsx`
- `51-zoom-and-magnification.md` - needs a test naming `apps/web/app/layout.tsx`
- `11-first-run-and-onboarding.md` - needs a test naming `apps/web/app/review/page.tsx`
- `93-productive-failure-studio.md` - needs a test naming `apps/web/src/components/ProductiveFailureStudio.tsx`
- `69-loading-and-large-data-accessibility.md` - needs a test naming `apps/web/src/components/tasks/WindowedTaskList.tsx`
- `86-feedback-blocks-and-stat-card.md` - needs a test naming `apps/web/src/lib/motion.tsx`
- `07-input-gestures-and-touch.md` - needs a test naming `apps/web/src/platform/haptics.ts`
- `99-knowledge-space-assessment.md` - needs a test naming `apps/web/src/server/handlers/knowledge-space/route.ts`
- `19-zoom-contrast-and-motion.md` - needs a test naming `apps/web/src/ui/InkPad.tsx`
- `63-hold-and-pause-states.md` - needs a test naming `apps/web/src/ui/OfflineBanner.tsx`
- `103-ontological-shift-engine.md` - needs a test naming `packages/core/src/conceptual-change/content.ts`
- `43-exam-accessibility-and-adjustments.md` - needs a test naming `packages/core/src/permissions/index.ts`

**Unspecified (2).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 15-plans-admin-export

108 pages: 44 reachable, 16 unproven, 0 unwired, 21 absent, 27 unspecified. **37 unfinished.**

**Absent (21).** The page names a module that does not exist, so the work is to build it.

- build `packages/core/src/billing/subscription.ts` - 2 pages: `72`, `73`
- `43-an-announcement-to-all-members.md` - build `packages/core/src/admin/announcements.ts`
- `42-exporting-the-member-list.md` - build `packages/core/src/admin/member-export.ts`
- `55-deactivating-a-member.md` - build `packages/core/src/admin/members.ts`
- `61-cancelling-the-subscription.md` - build `packages/core/src/billing/cancel.ts`
- `68-a-credit-balance-on-the-account.md` - build `packages/core/src/billing/credit-balance.ts`
- `46-changing-the-billing-currency.md` - build `packages/core/src/billing/currency.ts`
- `69-a-standing-discount-on-a-workspace.md` - build `packages/core/src/billing/discounts.ts`
- `97-a-disputed-charge.md` - build `packages/core/src/billing/dunning.ts`
- `50-invoice-delivery-and-resend.md` - build `packages/core/src/billing/invoice-mail.ts`
- `77-approaching-a-plan-limit.md` - build `packages/core/src/billing/limit-warnings.ts`
- `64-marking-an-invoice-paid-by-hand.md` - build `packages/core/src/billing/manual-settlement.ts`
- `82-a-one-off-charge-on-an-invoice.md` - build `packages/core/src/billing/one-off-charges.ts`
- `67-redeeming-a-promo-code.md` - build `packages/core/src/billing/promo-codes.ts`
- `66-requesting-a-refund.md` - build `packages/core/src/billing/refunds.ts`
- `51-a-spending-cap-with-alerts.md` - build `packages/core/src/billing/spend-cap.ts`
- `78-voiding-an-issued-invoice.md` - build `packages/core/src/billing/voiding.ts`
- `11-operator-runbooks-and-incidents.md` - build `packages/core/src/ops/incidents.ts`, `packages/core/src/ops/notice.ts`
- `57-recording-members-terms-acceptance.md` - build `packages/core/src/workspaces/terms.ts`
- `63-the-workspaces-default-timezone.md` - build `packages/core/src/workspaces/timezone.ts`

**Unproven (16).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/db/src/schema.ts` - 6 pages: `19`, `20`, `26`, `40`, `41`, `103`
- write a test naming `packages/core/src/ai/settings.ts` - 2 pages: `02`, `03`
- `53-a-buyers-own-reference-on-invoices.md` - needs a test naming `packages/core/src/billing/buyer-reference.ts`
- `54-downloading-all-invoices-at-once.md` - needs a test naming `packages/core/src/billing/invoice-archive.ts`
- `79-a-payment-link-on-an-open-invoice.md` - needs a test naming `packages/core/src/billing/payment-links.ts`
- `65-requesting-a-quote-before-subscribing.md` - needs a test naming `packages/core/src/billing/quotes.ts`
- `75-sending-invoices-to-an-extra-recipient.md` - needs a test naming `packages/core/src/billing/recipients.ts`
- `15-downgrade-over-limit.md` - needs a test naming `packages/core/src/entitlements/downgrade-preview.ts`
- `12-workspace-creation-and-defaults.md` - needs a test naming `packages/core/src/permissions/index.ts`
- `14-invitations-and-joining.md` - needs a test naming `packages/core/src/share-channels/engine.ts`

**Unspecified (27).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 17-capture

77 pages: 44 reachable, 13 unproven, 1 unwired, 17 absent, 2 unspecified. **31 unfinished.**

**Absent (17).** The page names a module that does not exist, so the work is to build it.

- `15-widgets-and-lock-screen.md` - build `apps/web/src/platform/sheet.ts`, `apps/web/src/server/handlers/capture/widget/route.ts`, `packages/core/src/capture/lock-drafts.ts`
- `57-power-capture-bulk-tools.md` - build `packages/core/src/bulkcap/email.ts`, `packages/core/src/bulkcap/export.ts`, `packages/core/src/bulkcap/links.ts`
- `36-offline-web-archive.md` - build `packages/core/src/capture/archive-cite.ts`, `packages/core/src/capture/archive-hash.ts`, `packages/core/src/capture/archive-page.ts`
- `19-capture-help-search-and-recovery.md` - build `packages/core/src/capture/batch.ts`, `packages/core/src/capture/privacy.ts`, `packages/core/src/capture/search.ts`
- `17-bookmarklet-deeplink-and-capture-address.md` - build `packages/core/src/capture/bookmarklet.ts`, `packages/core/src/capture/deeplink.ts`, `packages/core/src/capture/email-address.ts`
- `33-class-schedule-and-terms.md` - build `packages/core/src/capture/class-log.ts`, `packages/core/src/capture/class-reminder.ts`, `packages/core/src/capture/class-schedule.ts`
- `27-capture-workflows-by-situation.md` - build `packages/core/src/capture/daily.ts`, `packages/core/src/capture/exam-mode.ts`, `packages/core/src/capture/field.ts`
- `37-open-formats-and-folder-mirror.md` - build `packages/core/src/capture/export-attachments.ts`, `packages/core/src/capture/export-private.ts`, `packages/core/src/capture/export-verify.ts`
- `28-document-scanning.md` - build `packages/core/src/capture/scan-batch.ts`, `packages/core/src/capture/scan-evidence.ts`, `packages/core/src/capture/scan-filters.ts`
- `48-capture-composer.md` - build `packages/core/src/composer/basic.ts`, `packages/core/src/composer/dictation.ts`, `packages/core/src/composer/drafts.ts`
- `58-context-aware-capture.md` - build `packages/core/src/context/course.ts`, `packages/core/src/context/export.ts`, `packages/core/src/context/fields.ts`
- `55-digests-and-summaries-of-captures.md` - build `packages/core/src/digest/a11y.ts`, `packages/core/src/digest/daily.ts`, `packages/core/src/digest/export.ts`
- `38-browser-extension-capture.md` - build `packages/core/src/extension/auth.ts`, `packages/core/src/extension/blocklist.ts`, `packages/core/src/extension/permissions.ts`
- `56-narrative-captures-and-journaling.md` - build `packages/core/src/journal/calendar.ts`, `packages/core/src/journal/daily.ts`, `packages/core/src/journal/export.ts`
- `60-sequences-and-multi-step-capture.md` - build `packages/core/src/sequence/board.ts`, `packages/core/src/sequence/crop.ts`, `packages/core/src/sequence/mixed.ts`
- `49-draft-and-template-captures.md` - build `packages/core/src/templates/builtin.ts`, `packages/core/src/templates/calendar.ts`, `packages/core/src/templates/model.ts`
- `46-tag-suggestions-and-inbox-triage.md` - build `packages/core/src/triage/batch.ts`, `packages/core/src/triage/course.ts`, `packages/core/src/triage/empty.ts`

**Unwired (1).** The module exists and nothing reaches it: the work is a caller, a route or a button.

- `51-deep-links-and-urls.md` - exists, unreached: `apps/web/app/not-found.tsx`, `apps/web/public/sw.js`

**Unproven (13).** Reachable, with only a test that does not name it: the work is a test that does.

- `30-inbox-home-and-item-views.md` - needs a test naming `apps/web/app/inbox/page.tsx`
- `65-service-worker-caching-and-push.md` - needs a test naming `apps/web/public/sw.js`
- `31-mobile-quick-capture.md` - needs a test naming `apps/web/src/components/QuickHudModal.tsx`
- `63-gate-and-permission-prompts.md` - needs a test naming `apps/web/src/platform/permissions.ts`
- `54-overlay-and-floating-capture.md` - needs a test naming `apps/web/src/server/handlers/hud/capture/route.ts`
- `10-capture-accessibility.md` - needs a test naming `packages/core/src/capture/a11y/alt-text.ts`
- `35-long-recordings-and-lecture-audio.md` - needs a test naming `packages/core/src/capture/audio-share.ts`
- `74-extension-lock-sync.md` - needs a test naming `packages/core/src/focus-lock/fallback-proof.ts`
- `50-push-and-reminder-capture-links.md` - needs a test naming `packages/core/src/notification-center/gate.ts`
- `59-horizon-planned-captures.md` - needs a test naming `packages/core/src/notification-center/index.ts`
- `61-validation-of-captured-data.md` - needs a test naming `packages/core/src/practice/text.ts`
- `53-renewal-and-stale-captures.md` - needs a test naming `packages/db/src/repos/power-tools.ts`
- `45-kernel-of-capture-rules.md` - needs a test naming `packages/db/src/schema.ts`

**Unspecified (2).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 27-encryption-private-vault

141 pages: 114 reachable, 25 unproven, 0 unwired, 1 absent, 1 unspecified. **26 unfinished.**

**Absent (1).** The page names a module that does not exist, so the work is to build it.

- `99-a-secret-that-burns-after-one-reading.md` - build `packages/core/src/vault/one-time.ts`

**Unproven (25).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/core/src/access/effective-role.ts` - 2 pages: `29`, `97`
- write a test naming `packages/core/src/platform-input/clipboard.ts` - 2 pages: `90`, `92`
- `46-a-new-phone-and-platform-backups.md` - needs a test naming `apps/web/app/backup/page.tsx`
- `05-app-lock.md` - needs a test naming `apps/web/app/settings/security/page.tsx`
- `11-first-run-key-ceremony.md` - needs a test naming `apps/web/src/components/FirstRunGate.tsx`
- `127-making-a-new-password-or-key-inside-the-vault.md` - needs a test naming `apps/web/src/components/MaxFocusExitGate.tsx`
- `104-a-vault-item-on-the-lock-screen-a-widget-or-a-noti.md` - needs a test naming `apps/web/src/server/handlers/notifications/log/route.ts`
- `132-moving-a-vault-by-cable-or-by-nearby-transfer.md` - needs a test naming `packages/core/src/device-discovery/pairing-code.ts`
- `128-one-time-codes-kept-in-the-vault.md` - needs a test naming `packages/core/src/exam-packs/types.ts`
- `38-working-offline-for-a-long-time.md` - needs a test naming `packages/core/src/exam-sim/timing.ts`
- `56-a-device-with-no-secure-storage.md` - needs a test naming `packages/core/src/focus-lock/pin.ts`
- `54-rotating-the-key-when-someone-leaves.md` - needs a test naming `packages/core/src/focus-lock/session.ts`
- `67-answers-to-a-form-encrypted.md` - needs a test naming `packages/core/src/forms/export.ts`
- `89-a-vault-opened-on-a-shared-device.md` - needs a test naming `packages/core/src/platform-lock/attempts.ts`
- `51-when-the-platform-key-store-changes.md` - needs a test naming `packages/core/src/platform-passkeys/index.ts`
- `100-a-secret-that-a-script-uses.md` - needs a test naming `packages/core/src/platform-security/secrets.ts`
- `63-what-is-left-after-an-item-is-deleted.md` - needs a test naming `packages/core/src/private-vault/access-log.ts`
- `44-when-the-service-is-unreachable.md` - needs a test naming `packages/core/src/private-vault/ceremony.ts`
- `36-porting-to-a-new-platform.md` - needs a test naming `packages/core/src/private-vault/clipboard.ts`
- `45-several-workspaces-on-one-device.md` - needs a test naming `packages/core/src/private-vault/key-ring.ts`
- `42-when-the-device-runs-out-of-room.md` - needs a test naming `packages/core/src/private-vault/make-room.ts`
- `102-a-backup-code-kept-beside-the-key.md` - needs a test naming `packages/core/src/vault/backup-code.ts`
- `94-a-family-member-who-may-need-the-vault.md` - needs a test naming `packages/core/src/workspace/ownership.ts`

**Unspecified (1).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 20-courses-lms

54 pages: 26 reachable, 25 unproven, 0 unwired, 0 absent, 3 unspecified. **25 unfinished.**

**Unproven (25).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `apps/web/app/curriculum/page.tsx` - 4 pages: `49`, `50`, `51`, `52`
- write a test naming `packages/db/src/schema.ts` - 3 pages: `10`, `23`, `24`
- write a test naming `packages/core/src/elaborative-interrogation/engine.ts` - 2 pages: `42`, `43`
- `27-the-learners-frontier.md` - needs a test naming `packages/core/src/course-path/frontier.ts`
- `29-the-skill-graph.md` - needs a test naming `packages/core/src/course-path/graph.ts`
- `28-linting-a-course-path.md` - needs a test naming `packages/core/src/course-path/lint.ts`
- `33-time-estimates-versus-content.md` - needs a test naming `packages/core/src/course-path/model.ts`
- `39-course-index-paths.md` - needs a test naming `packages/core/src/curriculum/authoring/course-index.ts`
- `25-comparing-two-course-versions.md` - needs a test naming `packages/core/src/curriculum/authoring/diff.ts`
- `37-review-report-and-exercise-lint.md` - needs a test naming `packages/core/src/curriculum/authoring/exercise-lint.ts`
- `36-course-import-repair-and-slugs.md` - needs a test naming `packages/core/src/curriculum/authoring/hand-slug.ts`
- `38-course-identity-keys-and-text-terms.md` - needs a test naming `packages/core/src/curriculum/authoring/keyed.ts`
- `32-three-way-course-merge.md` - needs a test naming `packages/core/src/curriculum/authoring/merge-ack.ts`
- `34-safe-course-refactors.md` - needs a test naming `packages/core/src/curriculum/authoring/refactor.ts`
- `03-completion-and-certificates.md` - needs a test naming `packages/core/src/curriculum/progress.ts`
- `41-fact-bank-lint.md` - needs a test naming `packages/core/src/elaborative-interrogation/authoring.ts`
- `40-explanation-calibration.md` - needs a test naming `packages/core/src/elaborative-interrogation/calibration.ts`
- `12-completion-audits-and-recertification.md` - needs a test naming `packages/core/src/online/index.ts`
- `53-reciprocal-content-corpora.md` - needs a test naming `packages/core/src/reciprocal-teaching/content.ts`

**Unspecified (3).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 19-study-planning

65 pages: 36 reachable, 24 unproven, 0 unwired, 0 absent, 5 unspecified. **24 unfinished.**

**Unproven (24).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/core/src/difficulty-audit/index.ts` - 3 pages: `61`, `62`, `63`
- write a test naming `packages/core/src/elaborative-interrogation/engine.ts` - 2 pages: `43`, `44`
- write a test naming `packages/core/src/exam-prep/model.ts` - 2 pages: `13`, `24`
- write a test naming `packages/core/src/successive-relearning/successive-relearning-engine.ts` - 2 pages: `46`, `47`
- `07-exam-day-and-session-environment.md` - needs a test naming `apps/web/app/planner/page.tsx`
- `37-blueprint-directory-loading.md` - needs a test naming `packages/core/src/blueprint/directory.ts`
- `36-study-blueprint-storage-and-history.md` - needs a test naming `packages/core/src/blueprint/history.ts`
- `38-blueprint-plugin-bridge-and-library.md` - needs a test naming `packages/core/src/blueprint/library.ts`
- `34-study-blueprint-format.md` - needs a test naming `packages/core/src/blueprint/messages.ts`
- `35-study-blueprint-runtime.md` - needs a test naming `packages/core/src/blueprint/runtime.ts`
- `45-course-path-day-plan.md` - needs a test naming `packages/core/src/course-path/schedule.ts`
- `42-explanation-progress-report.md` - needs a test naming `packages/core/src/elaborative-interrogation/report.ts`
- `41-explanation-review-scheduling.md` - needs a test naming `packages/core/src/elaborative-interrogation/scheduler.ts`
- `27-focus-timer-state.md` - needs a test naming `packages/core/src/focus-timer/index.ts`
- `28-habit-plan-templates.md` - needs a test naming `packages/core/src/implementation-intentions/content.ts`
- `29-learner-profile-traits.md` - needs a test naming `packages/core/src/learner-profile/index.ts`
- `25-reminders-by-channel.md` - needs a test naming `packages/core/src/notification-center/index.ts`
- `64-pretesting-question-engine.md` - needs a test naming `packages/core/src/pretesting/index.ts`
- `11-notes-and-knowledge-capture.md` - needs a test naming `packages/core/src/study-session/model.ts`

**Unspecified (5).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 03-databases

41 pages: 12 reachable, 12 unproven, 0 unwired, 9 absent, 8 unspecified. **21 unfinished.**

**Absent (9).** The page names a module that does not exist, so the work is to build it.

- `36-history-undo-details.md` - build `apps/web/src/components/database/HistoryPanel.tsx`, `packages/db/src/repos/rowChangeLogRepo.ts`
- `14-cell-row-editing.md` - build `apps/web/src/components/database/RowPage.tsx`, `apps/web/src/components/database/fill-paste.ts`, `packages/core/src/databases/cell-edit.ts`
- `26-row-page-details.md` - build `apps/web/src/components/database/RowPanel.tsx`, `apps/web/src/components/database/RowProperties.tsx`
- `19-templates-duplication-details.md` - build `apps/web/src/components/database/RowTemplatePicker.tsx`, `apps/web/src/components/database/TemplateGallery.tsx`, `packages/core/src/databases/duplicate.ts`
- `31-view-management-details.md` - build `apps/web/src/components/database/ViewTabs.tsx`
- `27-chart-view-expansion.md` - build `apps/web/src/components/database/charts/BarChart.tsx`, `apps/web/src/components/database/charts/DataTable.tsx`, `apps/web/src/components/database/charts/DonutChart.tsx`
- `08-filter-operators-b.md` - build `packages/core/src/databases/filter-checkbox.ts`, `packages/core/src/databases/filter-contact.ts`, `packages/core/src/databases/filter-date.ts`
- `07-filter-operators-a.md` - build `packages/core/src/databases/filter-number.ts`, `packages/core/src/databases/filter-select.ts`, `packages/core/src/databases/filter-text.ts`
- `29-conversion-interop-details.md` - build `packages/core/src/databases/typeGuess.ts`

**Unproven (12).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/core/src/databases/filters.ts` - 2 pages: `18`, `33`
- `35-map-mindmap-view-details.md` - needs a test naming `apps/web/app/mindmap/page.tsx`
- `01-database-core.md` - needs a test naming `apps/web/src/lib/board-views.ts`
- `10-rollup-aggregations.md` - needs a test naming `packages/core/src/databases/aggregates.ts`
- `38-data-quality-details.md` - needs a test naming `packages/core/src/databases/import-staging.ts`
- `README.md` - needs a test naming `packages/core/src/databases/operators.ts`
- `09-sorts-and-grouping.md` - needs a test naming `packages/core/src/databases/sort.ts`
- `16-permissions-locking-details.md` - needs a test naming `packages/core/src/databases/views.ts`
- `39-limits-safety-details.md` - needs a test naming `packages/db/src/limits.ts`
- `25-linked-views-builtin-details.md` - needs a test naming `packages/db/src/repos/cards.ts`
- `20-special-properties-details.md` - needs a test naming `packages/db/src/schema.ts`

**Unspecified (8).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 12-history-sync

113 pages: 87 reachable, 16 unproven, 0 unwired, 2 absent, 8 unspecified. **18 unfinished.**

**Absent (2).** The page names a module that does not exist, so the work is to build it.

- `77-history-of-assisted-changes.md` - build `packages/core/src/history/assisted-export.ts`, `packages/core/src/history/assisted-filter.ts`, `packages/core/src/history/assisted-sync.ts`
- `81-history-of-room-visits.md` - build `packages/core/src/history/room-totals.ts`, `packages/core/src/history/room-visit-delete.ts`, `packages/core/src/history/room-visit-retention.ts`

**Unproven (16).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `apps/web/src/components/ShareChannelsPanel.tsx` - 2 pages: `98`, `99`
- write a test naming `packages/core/src/share-channels/engine.ts` - 2 pages: `70`, `85`
- `106-channel-history-screen.md` - needs a test naming `apps/web/app/shared/detail/page.tsx`
- `107-channel-history-across-surfaces.md` - needs a test naming `apps/web/app/shared/page.tsx`
- `05-offline-and-app-shell.md` - needs a test naming `apps/web/public/sw.js`
- `16-workspace-settings-history.md` - needs a test naming `apps/web/src/components/pages/AuditLogPanel.tsx`
- `23-own-contributions-export.md` - needs a test naming `apps/web/src/server/handlers/export/route.ts`
- `09-comment-and-membership-history.md` - needs a test naming `apps/web/src/server/handlers/pages/[id]/comments/route.ts`
- `37-account-deletion-in-a-shared-workspace.md` - needs a test naming `apps/web/src/server/handlers/pages/_collab.ts`
- `104-channel-version-analytics.md` - needs a test naming `packages/core/src/share-channels/analytics.ts`
- `36-recovering-an-interrupted-import.md` - needs a test naming `packages/db/src/migrations/runner.ts`
- `102-proposal-and-hosting-history.md` - needs a test naming `packages/db/src/repos/share-channel-host.ts`
- `41-history-of-study-sessions.md` - needs a test naming `packages/db/src/schema.ts`
- `94-history-of-host-side-full-sync.md` - needs a test naming `packages/db/src/share-channel-sync.ts`

**Unspecified (8).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 18-reading-annotation-ink

78 pages: 60 reachable, 7 unproven, 0 unwired, 10 absent, 1 unspecified. **17 unfinished.**

**Absent (10).** The page names a module that does not exist, so the work is to build it.

- `11-pdf-forms.md` - build `apps/web/src/components/PdfFormLayer.tsx`, `packages/core/src/pdf/form-autofill.ts`, `packages/core/src/pdf/form-export.ts`
- `38-audio-synced-notes.md` - build `packages/core/src/ink/audio-cost.ts`, `packages/core/src/ink/audio-edit.ts`, `packages/core/src/ink/audio-export.ts`
- `34-page-management-and-notebooks.md` - build `packages/core/src/ink/covers.ts`, `packages/core/src/ink/insert-pages.ts`, `packages/core/src/ink/notebook-export.ts`
- `64-packets-and-course-readers.md` - build `packages/core/src/packets/annotations.ts`, `packages/core/src/packets/export.ts`, `packages/core/src/packets/progress.ts`
- `58-quiz-from-reading.md` - build `packages/core/src/practice/context.ts`, `packages/core/src/practice/history.ts`, `packages/core/src/practice/io.ts`
- `44-lens-and-quote-tools.md` - build `packages/core/src/quotes/citation.ts`, `packages/core/src/quotes/collections.ts`, `packages/core/src/quotes/comment.ts`
- `40-shared-reading-groups.md` - build `packages/core/src/reading/group-marks.ts`, `packages/core/src/reading/group-mod.ts`, `packages/core/src/reading/group-plan.ts`
- `41-mark-styles-and-display.md` - build `packages/core/src/reading/margin-notes.ts`, `packages/core/src/reading/mark-styles.ts`, `packages/core/src/reading/overlaps.ts`
- `36-review-mode-and-comment-workflow.md` - build `packages/core/src/reading/pins.ts`, `packages/core/src/reading/review-compare.ts`, `packages/core/src/reading/review-due.ts`
- `59-slides-and-lecture-material.md` - build `packages/core/src/slides/handout.ts`, `packages/core/src/slides/ink.ts`, `packages/core/src/slides/outline.ts`

**Unproven (7).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `apps/web/src/ui/InkPad.tsx` - 5 pages: `08`, `10`, `18`, `26`, `29`
- `54-selection-and-gestures-in-reader.md` - needs a test naming `apps/web/app/reading/page.tsx`
- `67-reader-focus-and-permissions.md` - needs a test naming `apps/web/src/lib/use-permissions.ts`

**Unspecified (1).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 02-editor-blocks

35 pages: 15 reachable, 6 unproven, 0 unwired, 10 absent, 4 unspecified. **16 unfinished.**

**Absent (10).** The page names a module that does not exist, so the work is to build it.

- `22-collaboration-presence-details.md` - build `apps/web/src/components/editor/ConflictResolver.tsx`, `apps/web/src/components/editor/RemoteCursors.tsx`, `apps/web/src/components/editor/presence.ts`
- `27-date-time-details.md` - build `apps/web/src/components/editor/DatePicker.tsx`, `packages/core/src/blocks/dateParse.ts`, `packages/core/tests/dateparse/phrases.js`
- `32-emoji-details.md` - build `apps/web/src/components/editor/EmojiPicker.tsx`, `packages/core/src/emoji/dataset.ts`
- `16-layout-block-details.md` - build `packages/core/src/blocks/callout.ts`, `packages/core/src/blocks/columns.ts`, `packages/core/src/blocks/synced.ts`
- `19-text-tools-details.md` - build `packages/core/src/blocks/case.ts`, `packages/core/src/blocks/smart-punctuation.ts`, `packages/core/src/blocks/spellcheck.ts`
- `24-comment-thread-details.md` - build `packages/core/src/blocks/comments.ts`
- `33-turn-into-details.md` - build `packages/core/src/blocks/conversions.ts`
- `21-exporter-internals.md` - build `packages/core/src/blocks/export/envelope.ts`, `packages/core/src/blocks/export/escape.ts`, `packages/core/src/blocks/export/pipeline.ts`
- `26-storage-persistence-details.md` - build `packages/core/src/blocks/storage.ts`
- `20-outliner-reference-details.md` - build `packages/core/src/blocks/tree-ops.ts`

**Unproven (6).** Reachable, with only a test that does not name it: the work is a test that does.

- `09-new-block-types.md` - needs a test naming `apps/web/src/ui/InkPad.tsx`
- `25-accessibility-details.md` - needs a test naming `packages/core/src/a11y/wcag.ts`
- `06-autoformat-input-rules.md` - needs a test naming `packages/core/src/blocks/autoformat/index.ts`
- `14-learning-blocks-details.md` - needs a test naming `packages/core/src/blocks/flashcard.ts`
- `30-structural-blocks-details.md` - needs a test naming `packages/core/src/free-recall/index.ts`
- `15-media-block-details.md` - needs a test naming `packages/db/src/schema.ts`

**Unspecified (4).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 13-settings-i18n

1956 pages: 35 reachable, 9 unproven, 0 unwired, 0 absent, 1912 unspecified. **9 unfinished.**

**Unproven (9).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/core/src/a11y/wcag.ts` - 2 pages: `10`, `16`
- `1383-swipe-action-onboarding-note.md` - needs a test naming `apps/web/src/components/reading/ReaderBook.tsx`
- `46-audio-playback-settings.md` - needs a test naming `apps/web/src/lib/speech.ts`
- `06-notification-channels-detailed.md` - needs a test naming `apps/web/src/platform/reminders.ts`
- `36-import-limits-settings.md` - needs a test naming `packages/core/src/archive-limits.ts`
- `02-notifications-reminders-calendar-sync.md` - needs a test naming `packages/core/src/notification-center/index.ts`
- `23-about-updates-legal.md` - needs a test naming `packages/core/src/platform-policy/updates.ts`
- `35-sharing-workspace-settings.md` - needs a test naming `packages/core/src/share.ts`

**Unspecified (1912).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 22-observability-testing-release

64 pages: 23 reachable, 7 unproven, 1 unwired, 1 absent, 32 unspecified. **9 unfinished.**

**Absent (1).** The page names a module that does not exist, so the work is to build it.

- `11-dependencies-and-supply-chain.md` - build `packages/core/src/deps/audit.ts`, `packages/core/src/deps/registry.ts`, `packages/core/src/deps/repro.ts`

**Unwired (1).** The module exists and nothing reaches it: the work is a caller, a route or a button.

- `22-keeping-the-spec-honest.md` - exists, unreached: `packages/db/src/seed.ts`

**Unproven (7).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `packages/core/src/leagues/authority.ts` - 3 pages: `26`, `30`, `38`
- `28-bounded-archive-reading.md` - needs a test naming `packages/core/src/archive-limits.ts`
- `20-the-worker.md` - needs a test naming `packages/core/src/online/index.ts`
- `08-search-and-indexing.md` - needs a test naming `packages/core/src/search/rebuild.ts`
- `27-share-channel-bounds-in-tests.md` - needs a test naming `packages/core/src/share-channels/engine.ts`

**Unspecified (32).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 28-dialectic-argumentation

11 pages: 3 reachable, 7 unproven, 0 unwired, 0 absent, 1 unspecified. **7 unfinished.**

**Unproven (7).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `apps/web/src/server/handlers/dialectic/arena/route.ts` - 2 pages: `01`, `06`
- write a test naming `packages/core/src/dialectic/index.ts` - 2 pages: `04`, `05`
- `03-argument-scoring-and-fallacies.md` - needs a test naming `packages/core/src/dialectic/content.ts`
- `02-toulmin-structure.md` - needs a test naming `packages/core/src/dialectic/toulmin-engine.ts`
- `07-persistence-history-and-review.md` - needs a test naming `packages/db/src/repos/dialectic.ts`

**Unspecified (1).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 24-arabic-regional-exams

100 pages: 10 reachable, 5 unproven, 0 unwired, 1 absent, 84 unspecified. **6 unfinished.**

**Absent (1).** The page names a module that does not exist, so the work is to build it.

- `09-exam-content-authoring.md` - build `packages/core/src/exam-profiles/import.ts`

**Unproven (5).** Reachable, with only a test that does not name it: the work is a test that does.

- `00-index.md` - needs a test naming `apps/web/app/exam-sim/page.tsx`
- `10-exam-prep-integration.md` - needs a test naming `packages/core/src/exam-prep/model.ts`
- `17-exam-exchange.md` - needs a test naming `packages/core/src/share.ts`
- `28-question-types-depth.md` - needs a test naming `packages/core/src/types.ts`
- `06-regional-calendars.md` - needs a test naming `packages/db/src/repos/exam-dates.ts`

**Unspecified (84).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 31-learning-economy-and-forest-world

10 pages: 6 reachable, 4 unproven, 0 unwired, 0 absent, 0 unspecified. **4 unfinished.**

**Unproven (4).** Reachable, with only a test that does not name it: the work is a test that does.

- `08-achievements-catalogue.md` - needs a test naming `apps/web/app/motivation/page.tsx`
- `07-daily-quests.md` - needs a test naming `packages/core/src/motivation.ts`
- `06-avatar-and-forest-plots.md` - needs a test naming `packages/core/src/world/types.ts`
- `04-verified-coin-earning.md` - needs a test naming `packages/core/src/world/verification.ts`

### 37-site-blocking-and-focus-lock

9 pages: 4 reachable, 4 unproven, 0 unwired, 0 absent, 1 unspecified. **4 unfinished.**

**Unproven (4).** Reachable, with only a test that does not name it: the work is a test that does.

- write a test naming `apps/web/src/server/handlers/friction/route.ts` - 2 pages: `03`, `07`
- `04-extension-state-and-sync.md` - needs a test naming `apps/web/src/server/handlers/focus/bridge/route.ts`
- `05-friction-messages-and-tone.md` - needs a test naming `apps/web/src/server/handlers/focus/max/exit/route.ts`

**Unspecified (1).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 29-categorization-and-concept-formation

9 pages: 6 reachable, 2 unproven, 0 unwired, 0 absent, 1 unspecified. **2 unfinished.**

**Unproven (2).** Reachable, with only a test that does not name it: the work is a test that does.

- `01-studio-and-task-types.md` - needs a test naming `apps/web/app/categorization/page.tsx`
- `09-content-sets-norms-and-persistence.md` - needs a test naming `packages/core/src/prototype-exemplar/content.ts`

**Unspecified (1).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 30-review-arena-run-integrity

4 pages: 2 reachable, 2 unproven, 0 unwired, 0 absent, 0 unspecified. **2 unfinished.**

**Unproven (2).** Reachable, with only a test that does not name it: the work is a test that does.

- `04-arena-progression-and-export.md` - needs a test naming `apps/web/src/components/arena/CopyRunSummary.tsx`
- `02-arena-integrity-and-limits.md` - needs a test naming `packages/core/src/arena/index.ts`

### 43-load-and-scaffolding

8 pages: 6 reachable, 2 unproven, 0 unwired, 0 absent, 0 unspecified. **2 unfinished.**

**Unproven (2).** Reachable, with only a test that does not name it: the work is a test that does.

- `02-cognitive-load-benchmarks-and-studio.md` - needs a test naming `apps/web/app/cognitive-load/page.tsx`
- `01-cognitive-load-telemetry.md` - needs a test naming `apps/web/app/review/page.tsx`

### 48-practice-design-and-feedback

3 pages: 1 reachable, 2 unproven, 0 unwired, 0 absent, 0 unspecified. **2 unfinished.**

**Unproven (2).** Reachable, with only a test that does not name it: the work is a test that does.

- `02-feedback-studio.md` - needs a test naming `apps/web/src/components/FeedbackStudio.tsx`
- `01-complex-problem-solving-micro-worlds.md` - needs a test naming `apps/web/src/server/handlers/complex-problem-solving/route.ts`

### 49-visual-template-builder

9 pages: 5 reachable, 2 unproven, 0 unwired, 0 absent, 2 unspecified. **2 unfinished.**

**Unproven (2).** Reachable, with only a test that does not name it: the work is a test that does.

- `06-runtime-on-every-platform.md` - needs a test naming `apps/web/src/components/dashboard/widgets.tsx`
- `01-template-document-model.md` - needs a test naming `packages/core/src/blueprint/schema.ts`

**Unspecified (2).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 53-task-project-and-tag-detail-pages

2 pages: 0 reachable, 2 unproven, 0 unwired, 0 absent, 0 unspecified. **2 unfinished.**

**Unproven (2).** Reachable, with only a test that does not name it: the work is a test that does.

- `01-project-detail-page.md` - needs a test naming `apps/web/app/tasks/projects/detail/page.tsx`
- `02-tag-detail-page.md` - needs a test naming `apps/web/app/tasks/tags/detail/page.tsx`

### 56-dialogic-studio-handlers

2 pages: 0 reachable, 2 unproven, 0 unwired, 0 absent, 0 unspecified. **2 unfinished.**

**Unproven (2).** Reachable, with only a test that does not name it: the work is a test that does.

- `02-collaborative-scripts-handler.md` - needs a test naming `apps/web/src/server/handlers/collaborative/route.ts`
- `01-reciprocal-teaching-handler.md` - needs a test naming `apps/web/src/server/handlers/reciprocal-teaching/route.ts`

### 58-deliberate-and-system-dynamics-handlers

2 pages: 0 reachable, 2 unproven, 0 unwired, 0 absent, 0 unspecified. **2 unfinished.**

**Unproven (2).** Reachable, with only a test that does not name it: the work is a test that does.

- `01-deliberate-practice-handler.md` - needs a test naming `apps/web/src/server/handlers/deliberate/route.ts`
- `02-system-dynamics-handler.md` - needs a test naming `apps/web/src/server/handlers/system-dynamics/route.ts`

### 23-brainstorm-original-ideas

25 pages: 0 reachable, 1 unproven, 0 unwired, 0 absent, 24 unspecified. **1 unfinished.**

**Unproven (1).** Reachable, with only a test that does not name it: the work is a test that does.

- `01-study-system-ideas.md` - needs a test naming `apps/web/src/components/blueprints/BlueprintStudio.tsx`

**Unspecified (24).** These pages name nothing checkable. They are a documentation defect, not a queue item, and they are not counted in the unfinished figure.

### 47-debate-and-arena-experiences

2 pages: 1 reachable, 1 unproven, 0 unwired, 0 absent, 0 unspecified. **1 unfinished.**

**Unproven (1).** Reachable, with only a test that does not name it: the work is a test that does.

- `02-arena-3d-page.md` - needs a test naming `apps/web/app/arena-3d/page.tsx`

### 51-course-creation-and-import-page

1 pages: 0 reachable, 1 unproven, 0 unwired, 0 absent, 0 unspecified. **1 unfinished.**

**Unproven (1).** Reachable, with only a test that does not name it: the work is a test that does.

- `01-courses-new-page.md` - needs a test naming `apps/web/app/courses/new/page.tsx`

### 52-share-link-recipient-pages

2 pages: 1 reachable, 1 unproven, 0 unwired, 0 absent, 0 unspecified. **1 unfinished.**

**Unproven (1).** Reachable, with only a test that does not name it: the work is a test that does.

- `01-shared-detail-page.md` - needs a test naming `apps/web/app/shared/detail/page.tsx`

### 57-productive-failure-handler

1 pages: 0 reachable, 1 unproven, 0 unwired, 0 absent, 0 unspecified. **1 unfinished.**

**Unproven (1).** Reachable, with only a test that does not name it: the work is a test that does.

- `01-productive-failure-handler.md` - needs a test naming `apps/web/src/server/handlers/productive-failure/route.ts`

### 71-practice-and-readiness-handlers

2 pages: 1 reachable, 1 unproven, 0 unwired, 0 absent, 0 unspecified. **1 unfinished.**

**Unproven (1).** Reachable, with only a test that does not name it: the work is a test that does.

- `01-successive-relearning-handler.md` - needs a test naming `apps/web/app/api/practice/successive-relearning/route.ts`

### 72-editor-session-tabs-and-block-details

6 pages: 5 reachable, 1 unproven, 0 unwired, 0 absent, 0 unspecified. **1 unfinished.**

**Unproven (1).** Reachable, with only a test that does not name it: the work is a test that does.

- `02-notes-page.md` - needs a test naming `apps/web/app/notes/page.tsx`

### 32-idea-inbox-and-resurfacing

8 pages, none unfinished: 8 reachable, 0 unspecified. Nothing to pick up here.

### 33-journal-and-reflective-writing

8 pages, none unfinished: 8 reachable, 0 unspecified. Nothing to pick up here.

### 34-quotes-and-motivational-library

6 pages, none unfinished: 6 reachable, 0 unspecified. Nothing to pick up here.

### 35-agenda-and-daily-briefing

8 pages, none unfinished: 8 reachable, 0 unspecified. Nothing to pick up here.

### 36-notification-center-and-attention

7 pages, none unfinished: 7 reachable, 0 unspecified. Nothing to pick up here.

### 38-learning-insights-and-correlations

8 pages, none unfinished: 8 reachable, 0 unspecified. Nothing to pick up here.

### 39-analogy-and-apprenticeship

8 pages, none unfinished: 8 reachable, 0 unspecified. Nothing to pick up here.

### 41-physiology-and-body-metrics

6 pages, none unfinished: 6 reachable, 0 unspecified. Nothing to pick up here.

### 42-retrieval-and-practice-studios

3 pages, none unfinished: 3 reachable, 0 unspecified. Nothing to pick up here.

### 44-conceptual-change-and-reasoning

9 pages, none unfinished: 9 reachable, 0 unspecified. Nothing to pick up here.

### 45-spatial-and-representation

7 pages, none unfinished: 7 reachable, 0 unspecified. Nothing to pick up here.

### 46-self-regulation-and-sleep

7 pages, none unfinished: 7 reachable, 0 unspecified. Nothing to pick up here.

### 59-tasks-metrics-handler

1 pages, none unfinished: 1 reachable, 0 unspecified. Nothing to pick up here.

### 61-page-editor-and-links

3 pages, none unfinished: 3 reachable, 0 unspecified. Nothing to pick up here.

## How to reproduce these numbers

The classifier ships with this change: `node scripts/spec-status-census.mjs` prints the counts above, and `--details out.json` adds the per-page lists this document is built from. It reads the tree at `925a9e955` and needs nothing but Node: it walks the tree once, indexes every import (alias and relative, resolved), indexes which test files import which module, then classifies each page by the paths it cites. Re-running it after any change shows the movement. The marked pages are the only files the census touched, one inserted line each.
