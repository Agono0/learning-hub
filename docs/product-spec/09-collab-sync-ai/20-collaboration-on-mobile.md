# 09.20 Shared work on a phone

Repo facts checked at commit 37105ab against `apps/web/public/sw.js` (service worker with versioned caches), `apps/web/src/hub/schema-ddl.ts` (runtime DDL for the webview) and COL-106, HIS-039 and COL-172. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Most shared work happens on a phone, and a phone breaks assumptions a desktop editor makes: a smaller screen, a keyboard that covers half of it, a connection that drops in a lift, and a background tab that gets killed. These entries state what a shared surface does about each.

### COL-230 Commenting from a phone

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-230.1 to COL-230.3
- **What it does:** States the phone comment path, since commenting is the most common shared action on a phone and the least tolerant of a cramped layout.
- **Rules and edge cases:**
  1. The composer opens as a full-height sheet with the thread above it, and the keyboard never covers the text being typed or the send action.
  2. The audience line (COL-153) stays visible while typing, at the top of the sheet.
  3. A mention list opens above the keyboard with at most 5 suggestions (proposal), filtered as the learner types.
  4. The send action is reachable with the keyboard open and does not require scrolling.
  5. A draft is kept if the app is backgrounded mid-comment and restored on return, with the notice from COL-172.
  6. A comment posted on a phone shows the same pending state and retry as on any device (HIS-170).
  7. Thread replies on a phone indent by one level only; deeper replies show as "replying to X" with the parent quoted, because deep indentation is unreadable at 360 points wide.
  8. Attachment selection from the phone's file picker follows COL-111 limits, and a camera photo over the limit is refused before upload with the size shown.
  9. A test asserts the send action is visible with a simulated 300 point keyboard.
  10. A test asserts one-level indentation with a five-deep reply fixture.
- **Data:** no new table.
- **API and events:** comment create path; draft path.
- **UI:** full-height composer sheet, keyboard-aware layout, one-level indentation.
- **Repo placement:** mobile views in `apps/web/src/`.
- **Dependencies:** COL-153, COL-172, COL-111, HIS-170.
- **Acceptance:**
  - [ ] Send is reachable with the keyboard open at the smallest supported width.
  - [ ] The audience line stays visible while typing.
  - [ ] Deep replies render at one indent level with the parent quoted.
  - [ ] An over-limit photo is refused with its size shown.
- **Test plan:** layout tests with simulated keyboard heights; a fixture test for deep replies.
- **Sources:** none external. The 5 suggestion cap is a proposal.
- **Arabic and RTL:** The sheet is a single column in both directions; the audience line and the mention list follow reading order.
- **Baseline:** [ ] No mobile composer exists.

### COL-231 Editing a shared page on a phone

- **Parent / sub-features:** parent COL-230, children COL-231.1 to COL-231.3
- **What it does:** States what is different about editing shared content on a small screen, where the presence list and cursors cost space that the text needs.
- **Rules and edge cases:**
  1. On a phone, presence collapses to a count in the header, and cursors are off by default with a setting to turn them on.
  2. The block menu is a bottom sheet, not a floating menu, so it is reachable with a thumb and does not cover the block.
  3. Remote edit announcements still apply (COL-200) and are the primary signal on a phone, because cursors are usually off.
  4. A block-level history panel opens full-screen rather than as a side panel, because a side panel at this width leaves no room for the diff.
  5. The editor keeps the caret visible above the keyboard when a remote change adjusts it (COL-201).
  6. Long press selects a block; the action list names its actions in words, not icons alone.
  7. A page with more than 500 blocks (proposal) loads in windows on a phone even if the device could hold more, because memory is tighter.
  8. Switching apps for more than 5 minutes (proposal) shows the return summary (COL-173) on return, because a phone app is backgrounded constantly.
  9. A test asserts the presence count replaces the list at phone width.
  10. A test asserts the block menu is a sheet and that every action has a text label.
- **Data:** no new table.
- **API and events:** editor paths unchanged.
- **UI:** collapsed presence, bottom sheet menu, full-screen history, windowed loading.
- **Repo placement:** mobile editor in `apps/web/src/`.
- **Dependencies:** COL-200, COL-201, COL-173, COL-213.
- **Acceptance:**
  - [ ] Presence is a count at phone width.
  - [ ] The block menu is a sheet with text labels.
  - [ ] History opens full-screen.
  - [ ] A 501 block page loads in windows on a phone.
- **Test plan:** layout tests at phone width; a windowed loading test.
- **Sources:** none external. The 500 block and 5 minute figures are proposals.
- **Arabic and RTL:** The bottom sheet keeps actions in reading order; long-press selection does not depend on a side of the screen.
- **Baseline:** [ ] No mobile editor exists.

### COL-232 A phone that loses connection mid-edit

- **Parent / sub-features:** parent COL-230, children COL-232.1 to COL-232.3
- **What it does:** States what happens when a phone drops its connection while someone is typing into a shared page, which on a phone is the normal case rather than the exception.
- **Rules and edge cases:**
  1. Editing continues locally and operations queue (HIS-034), with the header showing offline (COL-105 wording) and no modal.
  2. A queued operation is sent on reconnect in the order it was made, per device (HIS-141).
  3. A reconnect after more than 10 minutes (proposal) re-reads the page's current state before replaying, and any queued operation that conflicts is surfaced as a conflict (HIS-145).
  4. A queued operation older than 24 hours is still sent, marked as old, because losing typed text is worse than an old edit.
  5. The offline banner is one line and does not block the editor or the keyboard.
  6. A phone that regains connection while in the background does not sync until the app is foregrounded, to avoid a half-applied state the learner cannot see.
  7. Switching from Wi-Fi to cellular mid-send does not duplicate an operation, because each queued operation carries its own id.
  8. A failed replay keeps the operation queued and shows one line with a retry, never a silent drop.
  9. Attachment uploads pause offline and resume on reconnect from the beginning of the file, not a partial resume, because partial uploads are not implemented (COL-111).
  10. A test simulates a 20 minute offline edit session and asserts every operation arrives exactly once.
- **Data:** no new table; queue from HIS-034.
- **API and events:** queue and replay paths.
- **UI:** one-line offline banner; retry line for a failed replay.
- **Repo placement:** sync client, mobile shell.
- **Dependencies:** HIS-034, HIS-141, HIS-145, COL-111.
- **Acceptance:**
  - [ ] A 20 minute offline session delivers every operation exactly once.
  - [ ] A background reconnect waits for foreground.
  - [ ] A network switch mid-send does not duplicate.
  - [ ] Uploads restart rather than resume.
- **Test plan:** simulated offline tests with operation counting; a network switch test.
- **Sources:** none external. The 10 minute and 24 hour figures are proposals.
- **Arabic and RTL:** The banner and retry line are single localized sentences; neither shifts the editor layout.
- **Baseline:** [~] A service worker and versioned caches exist. [ ] No offline queue on mobile, no replay rule stated.

### COL-233 Notifications on a phone

- **Parent / sub-features:** parent COL-230, children COL-233.1 to COL-233.3
- **What it does:** States how a shared-workspace notification behaves on a phone, where it is the main way a learner learns something happened.
- **Rules and edge cases:**
  1. Tapping a notification opens the exact object: the comment, the block, or the page at the block, not the workspace root.
  2. A notification never contains page text beyond the object's title and the actor's name, because a lock screen is public (COL-097).
  3. A notification for a thread the learner can no longer read opens a permission message, not an error.
  4. Grouping follows the coalescing rules (COL-097): one group per target, with a count.
  5. A notification arriving while the learner is in the same page does not appear; the in-app state updates instead (COL-171).
  6. Quiet hours and the daily cap apply as stated (COL-092), and the phone's own do-not-disturb is respected by the operating system rather than duplicated in the app.
  7. A notification is dismissible and its dismissal clears the in-app entry only when the learner acts on it, not on swipe.
  8. Deep links from a notification work after an app update that changed routes, and a stale link falls back to the workspace list with a line saying the item moved.
  9. A test asserts the notification payload contains no page body text, by marker string.
  10. A test asserts the deep link lands on the block, not the page top.
- **Data:** no new table.
- **API and events:** push payload; deep link handler.
- **UI:** grouped notifications; fallback line for a stale link.
- **Repo placement:** push sender, deep link handler in `apps/web/src/`.
- **Dependencies:** COL-092, COL-097, COL-171, COL-105.
- **Acceptance:**
  - [ ] The payload contains no page text, proven by a marker test.
  - [ ] The deep link lands on the block.
  - [ ] A stale link falls back with a stated line.
  - [ ] No notification appears for the page the learner is already in.
- **Test plan:** payload assertion tests; deep link tests including a stale route.
- **Sources:** none external.
- **Baseline:** [~] Push subscribe and delete exist with a VAPID key. [ ] No deep links, no grouping, no payload restriction stated.
- **Arabic and RTL:** Notification text is written in Arabic for `ar` with the actor name inserted naturally; the deep-linked page keeps its own direction.

### COL-234 A phone as a second device

- **Parent / sub-features:** parent COL-230, children COL-234.1 to COL-234.3
- **What it does:** States what a learner's phone sees when the same learner is also working on a laptop in the same page, since this is the common case and the most confusing one.
- **Rules and edge cases:**
  1. The learner's own devices appear as one member in presence, with a device count, not as two people.
  2. A cursor from the learner's other device is labelled as their own device and can be hidden in settings.
  3. A change made on the laptop is announced on the phone as "your other device edited this" rather than as another member (COL-173).
  4. Unsent drafts are per device (COL-172) and the phone shows a line when the laptop has an unsent draft in the same block, without showing its text.
  5. Presence on the phone does not double count the learner, and the member count in the header excludes their own other devices.
  6. Signing out one device leaves the other signed in and does not end the page session on the phone.
  7. A test asserts one presence row for two devices of the same learner, with a device count of two.
  8. A test asserts the member count excludes the learner's own devices.
  9. A remote operation from the learner's own device does not produce a conflict, because it is the same account and the merge rule applies per member.
  10. A device name is shown only to its owner; other members see one member with no device detail.
- **Data:** device registry from HIS-032.
- **API and events:** presence payload with device count; announcement source flag.
- **UI:** own-device cursor style; draft-exists line.
- **Repo placement:** presence module, editor.
- **Dependencies:** COL-016, HIS-032, COL-172, COL-173.
- **Acceptance:**
  - [ ] Two devices of one learner produce one presence row with a device count of two.
  - [ ] The header member count excludes own devices.
  - [ ] The draft-exists line shows without revealing text.
  - [ ] Other members see no device detail.
- **Test plan:** presence tests with two device sessions for one account; a draft line test.
- **Sources:** none external.
- **Baseline:** [~] A device registry is described in HIS-032. [ ] No own-device presence handling.
- **Arabic and RTL:** The draft-exists line is one localized sentence; the own-device cursor label is localized and follows the name.

### COL-235 A shared page read on a phone

- **Parent / sub-features:** parent COL-230, children COL-235.1 to COL-235.3
- **What it does:** States what a reader who is not editing gets on a phone, since most opens of a shared page are reads.
- **Rules and edge cases:**
  1. A read-only open loads content only, with no editor runtime, no cursors and no presence beyond a count.
  2. A reader's presence is still shared if they enabled presence (COL-133), because presence means viewing, not editing.
  3. A reader can comment from a read-only view when the page allows it (COL-153), and the composer is the same sheet.
  4. Comments are shown inline on their blocks, collapsed to a count per block, with a tap to open the thread.
  5. A read-only view never shows pending or offline states for edits, because there are none; it shows offline for the page itself.
  6. A page over the phone block window loads on scroll (COL-231) and states the total block count while loading.
  7. Attachment previews load on tap, not automatically, on a metered connection (COL-116).
  8. The reader's scroll position is remembered per page and restored on return.
  9. A test asserts no editor runtime is loaded in a read-only open, measured by module load.
  10. A test asserts inline comment counts match the number of threads on each block.
- **Data:** no new table.
- **API and events:** read-only view path.
- **UI:** inline comment counts, tap-to-open threads, on-tap previews.
- **Repo placement:** mobile read view in `apps/web/src/`.
- **Dependencies:** COL-230, COL-153, COL-116, COL-231.
- **Acceptance:**
  - [ ] A read-only open loads no editor runtime, proven by a module load test.
  - [ ] Inline counts match thread counts per block.
  - [ ] Previews do not load automatically on a metered connection.
  - [ ] Scroll position is restored on return.
- **Test plan:** module load assertion; fixture page comment count test.
- **Sources:** none external.
- **Baseline:** [ ] No separate read-only view exists.
- **Arabic and RTL:** Inline counts use locale digits; comment cards follow the block's direction and do not flip the page.
