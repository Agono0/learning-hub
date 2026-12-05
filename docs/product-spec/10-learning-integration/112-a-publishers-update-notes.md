# 10.112 A publisher's update notes

Header: repo read at branch head `d5a75ca8` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the one line a publisher can attach to a shared deck's update, so subscribers learn what changed from the person who changed it. The channel is DKC-007's family (`06-decks-hierarchy-and-settings.md`, `shareChannelManifests` at schema line 2429); the subscriber's per-deck log is `52-a-decks-change-log.md` (CHS-001); the card's own origin view is `69-where-a-card-came-from.md`.

Read in the tree before writing:

- CHS-001 (the log line an update already writes; the note joins it)

### UPN-001 Publishing an update offers one note, and the subscriber's log carries it

- **Parent / sub-features:** DKC-007's family.
- **What it does:** When the publisher pushes an update to a channel, the publish flow offers a single free-text line - "what changed" - which rides the manifest; every subscriber's deck change log (CHS-001) shows the update with the note attached.
- **Rules and edge cases:**
  - 1. The note is one line, length-capped and plain text, because it is a label for a diff, not a newsletter (NDL-001's no-surfaces-become-channels discipline).
  - 2. The note is optional; an update without one logs as "the publisher updated this deck" with the counts CHS-001 already computes (added, changed, removed by `sourceKey`), because counts are fact and a missing note is not an error, just a quiet publisher.
  - 3. The note is the publisher's own words, rendered escaped in the subscriber's direction, and carries no links, because a link channel into every subscriber's deck log is an abuse surface one flag queue (RCE-001) cannot watch.
  - 4. The note is immutable once published: a correction is a new update with its own note, because a change log whose entries change is not a log (the append-only discipline of 04's revlog, applied to words).
  - 5. The card origin view (69's family) shows the note of the update that last touched the card, because "where did this card come from" and "what did the author say about it" are one question at that moment.
  - 6. A test covers the note riding the manifest, the no-note fallback and the immutability.
- **Data:** the manifest JSON gains an optional `updateNote` per published version (schema line 2429's `manifestJson`; no table change); a new migration `0123_manifest_update_notes` records the shape bump in the manifest version field.
- **API and events:** the publish path accepts the note; event `channel.update.published` carries whether a note was present.
- **UI:** the publish flow's note field; the log line in CHS-001's view; the origin view's note.
- **Repo placement:** the publish flow (`apps/web`, `edit`), the manifest writer and reader (`packages/core/src/share-channels/`, `edit`), the migration with the others.
- **Dependencies:** DKC-007's family; CHS-001; 69's family; RCE-001.
- **Acceptance:**
  - [ ] The note reaches every subscriber's log; the fallback reads honestly; notes never change after publish.
- **Test plan:** the three cases.
- **Sources:** our design.
- **Baseline:** `[~]` manifests carry versions; no note field exists.
- **Arabic and RTL:** the note renders in the publisher's direction inside the subscriber's mirrored log.

### UPN-002 A subscriber can answer a note with silence or a report, never with a reply

- **Parent / sub-features:** UPN-001.
- **What it does:** The log line offers no reply affordance; the only paths from a note are the existing ones - read it, ignore it, or report a card through RCE-001 - because a reply channel from every subscriber is a support inbox no publisher signed up for (RCE-002's refusal, applied to the note).
- **Rules and edge cases:**
  - 1. The note line carries no action of its own beyond expanding to the update's counts, because affordances invite use, and the use we can support is reading.
  - 2. Where the publisher named a contact place on the channel page (RCE-002 rule 1), the log line links it under "contact the publisher," because the one sanctioned door should be findable from the words that prompt it.
  - 3. A test covers the absence of a reply affordance and the presence of the contact link when set.
- **Data:** none.
- **API and events:** none.
- **UI:** the log line's expander and the contact link.
- **Repo placement:** with UPN-001.
- **Dependencies:** UPN-001; RCE-002.
- **Acceptance:**
  - [ ] No reply path exists; the sanctioned contact door is linked when set.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the link label localizes.
