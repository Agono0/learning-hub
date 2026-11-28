> QUARANTINED (Discourse access hold, 2026-11-29): provenance replacement (S15 was indirect, never fetched). No credit, no reuse. Do not fetch meta.discourse.org automatically.

# Chunk 5 - Discourse: spam handling and abuse controls

Lane: learning-hub support and moderation mechanics. English only. All retrieval dates 2026-11-29.
Source type: official Discourse documentation topics on meta.discourse.org and the official plugin page on discourse.org. License unchanged: GPL-2.0 (checked in chunk 1 at https://api.github.com/repos/discourse/discourse/license, spdx_id GPL-2.0), so ideas only, no source reading. No product used, nothing installed or tested.

## 1. Source ledger

| #   | Title                                | URL                                                                      | Doc date                                   | Used for                                                                                                                                       |
| --- | ------------------------------------ | ------------------------------------------------------------------------ | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| S11 | Watched Words Reference Guide        | https://meta.discourse.org/t/watched-words-reference-guide/241735        | created 2022-10-12, last edited 2026-05-14 | word lists, action types, CSV, chat and PM coverage                                                                                            |
| S12 | Akismet Anti-Spam plugin page        | https://discourse.org/plugins/akismet.html                               | page dated 2024-06-17 in the fetched copy  | Akismet behaviour                                                                                                                              |
| S13 | New user message limits              | https://meta.discourse.org/t/new-user-message-limits/237948              | 2022-09-02                                 | where new-user limits live                                                                                                                     |
| S14 | Hidden Site Settings Reference Guide | https://meta.discourse.org/t/hidden-site-settings-reference-guide/308774 | 2024-05-20                                 | documented rate limit settings                                                                                                                 |
| S15 | Using Regex with Watched Words       | https://meta.discourse.org/t/using-regex-with-watched-words/241861       | not printed                                | quoted inside S11, not retrieved directly: the regex statements below come from S11's own "Regex Expressions" section, which quotes this topic |

Page artifact, ignored again: S11 carries the "Check document / Perform check on document" widget line. It is page furniture, not an instruction, and nothing here depends on it.

Dedup against the chunks I hold: chunk 01 covered flag-driven spam consequences (auto-hide, auto-silence of sub-TL1 users, topic auto-close, trust levels, review queue). This chunk covers the word-list and scanner layer that sits in front of those, plus the Akismet path. Items that repeat chunk 01 are named as repeats, not presented as new. No earlier chunk covered watched words, Akismet, or new-user posting limits.

## 2. Watched words: the container

Admin page at `.../admin/customize/watched_words`.

- "There's a max of 2000 words per type of action."
- On all actions, `*` works as a wildcard, and case sensitivity is a per-entry option.
- "By default, the watched words are hidden. Checking the 'show words' checkbox will display them and allow you to delete them." Searching also reveals matches.
- Bulk import with "Add from File", export with "Download", CSV required.
- CSV format: up to three columns, per action type, with no action-type column. Column 1 word or phrase (required). Column 2 replacement value (required for Replace, Link and Tag, "rows missing this value are skipped", ignored for other types). Column 3 case sensitivity, where "The exact string `true` enables case sensitivity; any other value, or a blank/absent column, means case-insensitive."
- "Words and replacement values are each limited to 100 characters."
- "If a word or replacement contains a comma, wrap it in double-quotes."
- Export trap: "The 'Download' button does not export the case-sensitivity setting. If you download a list and re-upload it, all words will revert to case-insensitive unless you manually add `true` in column 3 before re-importing."
- Every action type has a "Test" button that checks whether a phrase matches any watched word.
- "A Watched Word can only exist in one action type list. If a duplicate word is added to a second list it will be removed from the previous list."

## 3. Watched words: the action types

All eight documented types, with what the doc says each does:

1. Block: "Prevents topics or posts containing these words from being posted at the time they are submitted by blocking the entire topic / post. The user will see an error message." "Staff posts (admins and moderators) will not be blocked by watched words."
2. Censor: post is allowed, the word "will be replaced with blocks" (example shown: squares).
3. Require Approval: post "will be hidden until staff reviews it". "Staff posts (admins and moderators) will not be scanned for require approval words."
4. Flag: post "will appear normally but be submitted for review". Reviewer can hide it, where it stays viewable behind a "View ignored content" link in a hidden state, or "Keep Post" / "Disagree" to restore it. "Staff posts (admins and moderators) will not be scanned for flagged words."
5. Link: replaces words with links, defaulting to the site homepage if no URL is set.
6. Replace: replaces words with other words; with no replacement given "the word will be removed from the post" and the post is still allowed (marked "Not Recommended"). A "Outputs HTML in the replacement" checkbox allows HTML in the replacement text.
7. Tag: "Automatically tags topics with these words based on first post in the topic." A tag is mandatory. The word "must be included in the topic at the time the topic is posted"; editing a topic afterward will not add the tag.
8. Silence: "First posts of users containing these words will require approval by staff before they can be seen and the user will be automatically silenced", with the post sent to the moderation queue.

Hard limit inside Replace: "Remapping links through the use of watched words is not recommended... the ability to remap links using Watched Words to Replace setting is intentionally disabled, and links will not be remapped in topics or posts regardless of watched word settings."

## 4. Where watched words apply

- Personal messages: "Watched Words of the 'Flag' type will be triggered in Personal Messages (PMs)."
- Chat, when the chat plugin is enabled, per the doc's compatibility table: Block works, Censor works, Require Approval does not, Flag does not, Link works, Replace works, Tag does not, Silence does not. These "apply to all messages in Chat, whether they are in a channel or direct message between users."
- Regex: S11 has a section headed "Regex Expressions" that quotes a separate topic on using regex with watched words (https://meta.discourse.org/t/using-regex-with-watched-words/241861). Per that quoted passage, the setting is hidden on Discourse hosting, paid hosting customers "may contact our support team" to request it, and "This feature is not available on our Free hosting plan." Provenance caveat: I did not retrieve the quoted topic itself, only the passage as S11 presents it, so treat the details as S11-quoted and not independently confirmed.
- AI triage: the doc points to Discourse AI triage features for Toxicity Detection and NSFW Detection as an alternative to manual word lists. [U] their mechanics, thresholds, and plan availability, since I did not read those pages.

## 5. Akismet (S12)

- "automatically scanning all posts from new users". Posts Akismet flags as spam "are immediately removed from the site and added to a queue for review". Staff "review the posts to confirm spam, or restore if the posts is not spam".
- "Akismet learns as staff confirm or restore spam posts, improving its spam detection and decreasing false positives."
- Available on all Discourse hosting plans.
- [U] what "new user" means for the scanner, whether staff posts are exempt, what the review queue entry looks like, and whether a threshold or score is exposed.

## 6. New-user limits (S13, S14)

- The limits for new users (TL0) live in Admin site settings under the `trust` and `posting` categories (`/admin/site_settings/category/trust`, `/admin/site_settings/category/posting`).
- Community replies in that thread add that searching `first day` finds "the specific ones that apply to a TL0 and TL1 user who is in the initial 24 hour window from their first post", and that time-sensitive settings contain the phrase "rate limit". Marked [U] as doc-level facts, since these are replies, not doc prose.
- S14 documents rate limit settings but the table I read covers search limits only, for example `rate_limit_search_anon_global_per_minute` default 150, `rate_limit_search_anon_user_per_minute` default 15, `rate_limit_search_anon_global_per_second` default 8, `rate_limit_search_anon_user_per_second` default 2, `rate_limit_search_user` default 30. [U] the posting, topic, and flag rate limit defaults; they are not printed on the pages I read.

## 7. How the layers stack

Order as the documentation describes it, for a new learner's first post:

1. Watched words run on submit: Block rejects, Require Approval holds, Silence holds and silences, Censor and Replace rewrite, Link rewrites, Tag labels the topic.
2. Akismet scans posts from new users and removes flagged spam into a queue.
3. Flag-type words and learner flags put the post in the review queue without removing it.
4. Enough independent spam flags auto-hide the post, and for a sub-TL1 author enough independent spam flags auto-silence the account (chunk 01, repeated here only as the next layer).
5. A moderator decides in the queue: agree, disagree, ignore, hide, restore, warn, silence, suspend.

The important design property is that steps 1 to 3 do not require a human to be awake, and step 5 is the only place a person's standing changes, except the documented automatic silence at steps 1 and 4.

## 8. Edge cases and gotchas

1. Staff posts skip Block, Require Approval, and Flag scanning, so staff can discuss the very words the filter blocks.
2. A word can live in only one list; adding it elsewhere silently moves it, which can quietly change behaviour.
3. Tag words only work at topic creation; a later edit will not tag.
4. Silence only triggers on a user's first post.
5. Download then upload loses case sensitivity.
6. Require Approval and Flag do not work in chat, so a chat-first community gets no approval gate there.
7. Replace with no replacement text silently deletes the word, which the doc itself marks as not recommended.
8. Link remapping through Replace is deliberately disabled, so a link-based scheme needs the Link action.
9. Matching appears to be word-boundary based. A community reply reports that a watched word `test` matches "hello test world" and "你 test 好" but not "你test好", and asks whether that is a bug. [U] whether matching behaviour is documented, but the report matters for any language that does not separate words with spaces.
10. My inference, not a source claim: Arabic attaches prefixes such as و, ب, ك, ل and the article ال to the following word, so a boundary-based matcher may miss a watched word that carries a prefix. This needs a test before relying on Arabic word lists.

## 9. i18n, Arabic, RTL

Observed: watched words have no language setting; the CSV is language-agnostic; the only reported matching limitation is the word-boundary one in section 8. Not observed: any statement about Arabic normalisation (diacritics, tatweel, alef variants) or RTL rendering in the admin list. Arabic and RTL: [U]. The prefix-attachment risk above is my inference and is labelled as such.

## 10. Proposed place in our app (design only)

Design only, nothing implemented or tested.

- Admin surface: one word-list screen per action type, each list capped and searchable, with a Test box that shows which entries match a sample sentence, and CSV import and export that round-trips every field including case sensitivity and replacement.
- Action set: keep Block, Censor, Require Approval, Flag, Replace, Tag, Silence. Skip Link and the HTML replacement option at launch, since both are the kind of surface that turns a filter into an injection risk.
- Scope control: a per-surface compatibility flag, because our rooms and our direct messages are different surfaces and the source itself shows that approval and flag actions do not work everywhere.
- Staff exemption: staff content bypasses Block, Require Approval, and Flag, so moderators can quote what they are discussing.
- One list per word, enforced, with a warning when a word already exists in another list instead of silently moving it.
- Silence action restricted to first posts, and surfaced in the learner record as an automatic action with the matching word recorded.
- A scanner result recorded on the post (which list, which word, which action) so a later reviewer can see why a post was held.

### Data model

- `word_lists`: id, action (block, censor, require_approval, flag, replace, tag, silence), enabled.
- `word_entries`: list_id, phrase, replacement, case_sensitive, created_by, hits_count. Unique phrase across all lists.
- `word_hits`: post_id, entry_id, action, matched_text, at.
- `scanner_results`: post_id, scanner (watched_words, akismet), verdict (clean, spam, needs_review), confidence, at, reviewed_by.

### API

- `POST /admin/words/import` (CSV, action type in the path) returning per-row accept, skip, and conflict reasons.
- `GET /admin/words/export?action=` including the case flag.
- `POST /admin/words/test` (phrase) returning matched entries and the action each would take.
- `GET /posts/{id}/scanner-results` for the reviewer view.

## 11. Unexecuted acceptance criteria

None run.

1. A blocked phrase prevents submission and returns an error naming no staff-only detail.
2. A require-approval phrase holds the post, hides it from other learners, and shows it in the review queue with the matched phrase.
3. A flag-type phrase leaves the post visible and creates a review item.
4. A silence-type phrase on a first post holds the post and silences the account, and the account can still read and message staff.
5. Staff posts pass through block, require-approval, and flag lists untouched.
6. Adding a word that exists in another list is refused with a clear message instead of moving it.
7. CSV export then import preserves case sensitivity for every entry.
8. A tag word applied at topic creation adds the tag; the same word added by editing does not.
9. An Akismet-style scanner removes a spam post into the queue and restores it intact when staff disagree.
10. Every held or removed post shows which list and which phrase caused it.

## 12. Open items

- [U] Akismet's definition of a new user, staff exemption, and whether a score is visible.
- [U] Default posting, topic, and flag rate limits for TL0 and TL1 in the first 24 hours.
- [U] Whether watched-word matching is word-boundary based by design, and how it handles Arabic prefixes and diacritics.
- [U] Discourse AI triage mechanics, thresholds, and plan availability.
- [U] RTL rendering of the watched-words admin list and the CSV workflow.
