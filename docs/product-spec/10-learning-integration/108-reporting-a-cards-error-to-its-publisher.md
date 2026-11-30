# 10.108 Reporting a card's error to its publisher

Header: repo read at branch head `f116eaeb` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the subscriber's one channel back upstream: flagging a card in a shared deck as wrong or unclear, so the publisher can fix it once for everyone. The share channel is DKC-007's family (`06-decks-hierarchy-and-settings.md`); unsubscribing is USB-001's family (`70-unsubscribing-from-a-shared-deck.md`); a subscriber's own corrections stay local by DKC-007's copy-is-yours rule.

Read in the tree before writing:

- `06-decks-hierarchy-and-settings.md` (the `shareChannelManifests`, `shareChannelSubscriptions`, `shareChannelItems` tables the report path joins)

### RCE-001 A subscriber can flag a shared card's error, and the publisher gets a queue, not a flood

- **Parent / sub-features:** DKC-007's family.
- **What it does:** On a card from a shared deck, a report action takes a short reason (typo, wrong answer, unclear, other with a line of text) and files it to the deck's publisher, who sees a per-deck queue of reports.
- **Rules and edge cases:**
  - 1. The report carries the card's `sourceKey` and the reason, never the subscriber's notes, edits or scheduling state, because the copy is the subscriber's (DKC-007's rule) and only the upstream card is the publisher's business.
  - 2. The publisher's queue groups reports by card and shows counts, because forty subscribers flagging one wrong answer is one problem, not forty messages.
  - 3. A subscriber sees their own open reports and nothing about other subscribers, because the channel is one-to-one and the crowd's existence is the publisher's number, not the subscriber's view.
  - 4. The publisher's fix ships through the ordinary channel update (CRD-001 rule 4's `sourceKey` re-import), and the report closes itself when the card updates, because a fixed card still wearing an open flag is a status lie.
  - 5. The publisher can dismiss a report with no action; the subscriber is never notified of the dismissal, because a per-report reply channel is a messaging product, and this file refuses to grow one (NDL-001's spirit).
  - 6. Reporting is rate-limited per subscriber per deck (the platform's abuse stance, 11's family), and abuse of the channel is the publisher's blocklist decision, stated in the queue's copy.
  - 7. A test covers filing, grouping, close-on-update and the dismissal silence.
- **Data:** a new migration `0110_card_reports`: `cardReports` (id, channelId, sourceKey, reporterUserId (hashed in the publisher's view), kind, note?, state (`open`, `closedByUpdate`, `dismissed`), createdAt, resolvedAt?).
- **API and events:** `POST /api/channels/:id/reports`, `GET /api/channels/:id/reports` (publisher), `POST /api/reports/:id/dismiss`. Events `card.reported`, `card.report.closed`.
- **UI:** the report action on a shared card; the publisher's queue on the deck's channel page.
- **Repo placement:** the routes (`apps/web`, `new`), the queue query (`packages/core/src/`, `new`), the migration with the others.
- **Dependencies:** DKC-007's family; CRD-001 rule 4; USB-001's family.
- **Acceptance:**
  - [ ] Reports group by card; a channel update closes them; dismissal is silent; subscriber data stays minimal.
- **Test plan:** the four cases.
- **Sources:** our design.
- **Baseline:** [ ] no report path exists on the share channel.
- **Arabic and RTL:** the report sheet and queue mirror; the reason kinds localize.

### RCE-002 The report channel is errata, not a classroom

- **Parent / sub-features:** RCE-001.
- **What it does:** The report sheet says what the channel is for in one line - errors in this card - and offers no freeform thread, no questions to the publisher and no expectations of reply, because a shared deck's subscribers can be thousands and a reply obligation would bury every publisher.
- **Rules and edge cases:**
  - 1. A subscriber who wants discussion is pointed at the place the publisher named on the channel page (DKC-007's manifest carries an optional contact link), stated here so the refusal has somewhere to send people.
  - 2. A publisher who never reads reports may set the channel's "reports not monitored" flag, and the report sheet then says so before the subscriber types, because an unmonitored queue presented as a promise is the status lie again.
  - 3. A test covers the flag's copy appearing before filing.
- **Data:** `shareChannelManifests` gains `reportsMonitored` in the same migration `0110_card_reports`.
- **API and events:** none new.
- **UI:** the one-line purpose copy and the not-monitored notice.
- **Repo placement:** with RCE-001.
- **Dependencies:** RCE-001; DKC-007's family.
- **Acceptance:**
  - [ ] The sheet states the purpose; an unmonitored channel says so up front.
- **Test plan:** the copy test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the notices localize.
