# 10.102 No public deck library

Header: repo read at branch head `818c6528` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a scope decision stated once: decks travel by link and channel, and there is no browsable public library of decks. Sharing is DKC-007's family (`06-decks-hierarchy-and-settings.md`); unsubscribing is `70-unsubscribing-from-a-shared-deck.md` (USB-001's family); the same refusal on the template side is `../07-design-marketplace/`'s own affair and this file does not speak for it.

Read in the tree before writing:

- `06-decks-hierarchy-and-settings.md` (DKC-007) for the share-link and channel mechanics

### NDL-001 Decks are shared by link only; there is no browse, no search and no listing of strangers' decks

- **Parent / sub-features:** DKC-007's family.
- **What it does:** A deck reaches another learner through a share link or a channel the owner deliberately publishes. The product offers no surface that lists, ranks or searches decks across the platform.
- **Rules and edge cases:**
  - 1. A public library is a moderation product, not a sharing feature: the moment strangers' decks are listed, the platform owns spam review, content policy, takedown and ranking fairness, and this scope is refused here in plain words, because a library added "just as a list" inherits all of it anyway.
  - 2. The share link (DKC-007.3's family) remains the whole answer: it works for a classroom, a forum post or a message thread, because the publisher's own channels are where their audience already is.
  - 3. No deck is ever listed, indexed or suggested to anyone who was not given its link, and the publish sheet says so, because an owner sharing with their class is not consenting to a directory.
  - 4. Search engines see no deck index page because none exists; a shared deck's landing page is reachable only by its link, per the share-channel rules.
  - 5. A workspace's internal sharing (its own members) follows the workspace's own surfaces and is not a public library; the distinction is stated so "we already have sharing" never mutates into a directory.
  - 6. If a public library is ever reconsidered, it arrives as its own spec folder with moderation, policy and ranking owned from the first entry, stated here so a future proposal knows its price.
  - 7. A test asserts no route enumerates decks across accounts.
  - 8. The community library (`/api/online/library`) is the one permitted case, and it is permitted
       because it already exists as a live feature rather than because a directory is wanted: it lists
       items an author deliberately published to it, with its own moderation surface, and removing it
       would take a working feature away from people to satisfy a document. The refusal above still
       governs the app's own surfaces: no deck becomes reachable by browsing there, and a second
       directory is a new decision, not an extension of this one.
- **Data:** none.
- **API and events:** none; the absence is the contract.
- **UI:** the publish sheet's line stating link-only reach.
- **Repo placement:** the line with the share surface (`apps/web`, `new` copy); no new code paths.
- **Dependencies:** DKC-007's family; USB-001's family.
- **Acceptance:**
  - [ ] No cross-account listing route exists; the publish sheet states link-only reach.
- **Test plan:** the route test.
- **Sources:** our design.
- **Baseline:** [ ] verify no listing route exists today, per the share-channel design.
- **Arabic and RTL:** the line localizes.

### NDL-002 The refusal never blocks a course's own distribution

- **Parent / sub-features:** NDL-001.
- **What it does:** Courses and curricula (08's and 09's families) that distribute decks to their own enrolled learners are ordinary channel sharing inside a known audience, not a public library, and this entry says so explicitly.
- **Rules and edge cases:**
  - 1. Enrollment is the link: a course's learners receive its decks through the course's own channel, because the audience is defined by the course, not by discovery.
  - 2. A course's public page may say its decks exist without listing strangers' decks, because describing one's own material is publishing, not a directory.
- **Data:** none.
- **API and events:** none.
- **UI:** none new.
- **Repo placement:** with NDL-001.
- **Dependencies:** NDL-001; 08's, 09's families.
- **Acceptance:**
  - [ ] Course distribution stays inside the channel model.
- **Test plan:** a channel-scope test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no new surface.
