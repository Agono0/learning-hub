> QUARANTINED (access-compliance hold, 2026-11-29): excluded from credit and reuse. Provenance kept. No factual falsity implied. Reason: the source site terms may restrict automated or systematic retrieval (Discourse meta ToS; Zotero terms 6(h) and Elsevier terms for citations), and earlier fetches predated that check. Do not fetch those domains automatically. Counted separately from credited totals.

> EVIDENCE: Discourse moderation, docs only. Auto-hide sources conflict, the ten-minute retraction is disputed, defaults are not release-pinned.

# Chunk 1 - Discourse: flags, review queue, trust levels, user actions

Lane: learning-hub support and moderation mechanics. English only. All retrieval dates 2026-11-29.
Source type: official Discourse documentation topics on meta.discourse.org (Discourse-staff authored, tagged `moderation`, `trust-levels`, `reference`, `how-to`), plus one official Data Explorer query collection. No source code read, no product used, nothing installed or tested.

## 0. License check (done before reading anything else)

- Project: Discourse (discourse/discourse).
- License observed: GPL-2.0. Endpoint `https://api.github.com/repos/discourse/discourse/license` (retrieved 2026-11-29) returns `"license":{"key":"gpl-2.0","name":"GNU General Public License v2.0","spdx_id":"GPL-2.0"}`, file `LICENSE.txt`, html_url `https://github.com/discourse/discourse/blob/main/LICENSE.txt`.
- Quoted line from the decoded license file served at that endpoint: "GNU GENERAL PUBLIC LICENSE / Version 2, June 1991".
- Consequence applied: GPL means ideas only. No Discourse source file, migration, model or test was read. Everything below comes from published documentation prose and from field names that the documentation itself prints in example queries.

## 1. Source ledger

| #   | Title                                                 | URL                                                                                    | Doc date (as printed on page)              | Used for                                                                      |
| --- | ----------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| S1  | Understanding post flags in Discourse                 | https://meta.discourse.org/t/understanding-post-flags-in-discourse/275                 | created 2013-02-05, last edited 2024-06-18 | flag consequences, thresholds, defaults                                       |
| S2  | Moderation flags                                      | https://meta.discourse.org/t/moderation-flags/325589                                   | created 2024-09-09, last edited 2025-07-11 | system flags, custom flag fields                                              |
| S3  | Discourse Moderation Guide - Part 3: Managing Content | https://meta.discourse.org/t/discourse-moderation-guide-part-3-managing-content/406266 | 2026-06-27                                 | flag dialog, review queue, action bundles, notifications, approval, slow mode |
| S4  | Discourse Moderation Guide - Part 2: Managing Users   | https://meta.discourse.org/t/discourse-moderation-guide-part-2-managing-users/406265   | 2026-06-27                                 | warning, silence, suspend, lock trust level                                   |
| S5  | Discourse Moderation Guide - Part 1: Getting Started  | https://meta.discourse.org/t/discourse-moderation-guide-part-1-getting-started/63116   | 2017-05-22, edited 2026-06-26              | staff category, whispers, lounge                                              |
| S6  | Trust Level Permissions Reference                     | https://meta.discourse.org/t/trust-level-permissions-reference/224824                  | created 2022-04-20, edited through 2024-03 | permission grid by trust level                                                |
| S7  | Discourse Trust Levels: A Detailed Explanation        | https://meta.discourse.org/t/discourse-trust-levels-a-detailed-explanation/396792      | 2026-02-23                                 | promotion requirements and numbers                                            |
| S8  | Managing user reputation and flag priorities          | https://meta.discourse.org/t/managing-user-reputation-and-flag-priorities/123464       | created 2019-07-19, edited 2024-10-15      | flag accuracy bonus, priority, sensitivity                                    |
| S9  | Analyzing Moderation and Flagging Activity Reports    | https://meta.discourse.org/t/analyzing-moderation-and-flagging-activity-reports/352174 | not printed on retrieved page              | field names and enum values printed in example queries                        |
| S10 | A new review queue layout with all new features       | https://meta.discourse.org/t/a-new-review-queue-layout-with-all-new-features/388194    | 2025-11-13                                 | notes, timeline, insights tab, `reviewable_notes` table                       |

Page artifact, ignored: the meta.discourse.org doc topics embed a "Check document / Perform check on document" line. That is a widget in Discourse's own doc-check feature, not an instruction to me, and nothing in this chunk is based on it.

Dedup status: I hold no earlier chunk files for Discourse. Every mechanism below is a candidate, unverified against any prior chunk file. Nothing here is claimed as new or distinct.

## 2. Flag model

### 2.1 System flags (S2)

Documented default set, in order: "Send @username a message", Off-Topic, Inappropriate, Spam, Illegal, Something Else.

Constraints stated: position can be changed and flags can be disabled, but system flags cannot be edited or deleted. "Send @username a message" is always pinned to first position and cannot be reordered. If all flags are disabled, the flag icon no longer appears on the post menu.

### 2.2 Custom flags (S2)

Fields on the create-flag form, exactly as documented:

- Name (a unique identifier)
- Description
- "Display this flag on": posts, topics, or chat messages (chat only if the chat plugin is enabled)
- "Prompt users to provide additional reasons"
- "Enable this custom flag after saving"
- "Auto hide flagged content": when enabled, content flagged with this flag type is automatically hidden once the flag threshold is reached

Lifecycle rules stated: a flag that has been used cannot be deleted, only disabled; a used custom flag can still be edited; admins reach this at `/admin/config/flags`.

### 2.3 What the flag dialog offers (S3)

Message User (opens a PM dialog and "does not appear in the moderator review queue"), Off-topic, Inappropriate, Spam, Illegal (custom message plus a checkbox that the message is accurate and complete), Something Else (custom message). Admins can "customize, reorder, enable, or disable flag types" and are not limited to the seeded defaults.

### 2.4 Internal flag type identifiers printed in documentation queries (S9)

`post_action_type_id` values shown in the doc's example SQL: 3 off_topic, 4 inappropriate, 6 notify_user, 7 notify_moderators, 8 spam, 10 illegal, and "Something else" mapped with a NULL id. Reviewable decision codes printed in the same queries: 0 pending, 1 agreed, 2 disagreed, 3 ignored.

These are the field and enum names Discourse documents for its own reporting, useful as a reference vocabulary. They are not our schema.

## 3. What a flag actually triggers

### 3.1 Single flag (S1)

The post appears in the review queue; staff and category moderators can review it. Actions available to staff, as listed: agree with the flag, disagree with the flag, ignore the flag, hide the post (which triggers an automatic private message to the author encouraging an edit), silence the user, suspend the user, delete the post.

Also stated: with `high_trust_flaggers_auto_hide_posts` enabled (the default), "a single spam flag from a Trust Level 3+ user will automatically hide a Trust Level 0 user's post."

### 3.2 Multiple flags, score and auto-hide (S1)

A post is automatically hidden when "the accumulated flag score exceeds a threshold determined by the `hide_post_sensitivity` site setting". Flag score is "calculated based on the flagger's trust level and flagging accuracy - higher trust users contribute more score per flag."

Three different views once hidden: the author sees a message that the post was flagged by the community; the community sees that the post is temporarily hidden; staff sees the post dimmed. A friendly PM goes to the author explaining next steps and that editing can un-hide the post.

Documented contradiction to preserve: S3 states flatly "Posts with 3 flags will be automatically hidden without waiting for moderator action", while S1 and S8 describe the threshold as computed from sensitivity plus flagger trust and accuracy, and S3 itself later says the calculation is complex and learned. Treat "3 flags" as an illustrative figure the doc uses, not a constant. [U] exact numeric score required at each sensitivity level: no doc retrieved states the numbers.

### 3.3 Edit, re-flag, and deletion of hidden posts (S1)

- Author edits a flagged post: the post is "immediately un-hidden" and remains in the review queue for moderation.
- Author does not edit: the post stays hidden indefinitely unless a moderator intervenes; with `delete_old_hidden_posts` enabled (the default), hidden posts are "automatically deleted after 30 days". A staff reply in the same thread clarifies this is standard deletion, so it is hidden from normal users rather than purged from the database.
- Re-flagging a post hidden by flags, after it was edited: flags "require manual handling by a moderator. No further automatic editing opportunities are given to the user."

### 3.4 Flag retraction window (S1)

Users can retract their own flags within the `post_undo_action_window_mins` window (default 10 minutes). After that, "only moderators can resolve the flag." A 2022 reply in the same thread says the earlier ability for non-moderators to clear their own flags was removed, which conflicts with the current doc text; the doc text is the maintained statement, so the 10 minute retraction window stands as documented. [U] whether retraction still exists in the current release.

### 3.5 Things that do not affect the outcome (S1)

Likes do not matter: "a flagged post will be hidden regardless of the number of likes" (a staff reply adds that even 50 likes will not save a post that hits the threshold). Only moderators can see who flagged a post, and staff can see who flagged, the flag type, and when.

### 3.6 Automatic silencing of a new user (S1)

Users below Trust Level 1: if such a user "receives spam flags from at least `num_users_to_silence_new_user` unique users (default: 3) and the accumulated spam score exceeds the `silence_new_user_sensitivity` threshold", the user "will be automatically silenced, preventing further posting until a moderator reviews the flags."

### 3.7 Automatic topic closure (S1)

If "the accumulated flag score across a topic exceeds the `auto_close_topic_sensitivity` threshold, and the flags come from at least `num_flaggers_to_close_topic` unique users (default: 5), the topic closes automatically for `num_hours_to_close_topic` hours (default: 4), pending moderator review."

S3 adds a sharp edge worth carrying: "Discourse does not automatically close a topic if it receives a flag, even if you have set the `num flaggers to close topic` site setting to 1", because the check weighs the flaggers' historical accuracy and trust level. Accurate flaggers can close a topic with a single flag; flaggers with a poor record need more.

### 3.8 Who can hide what, by trust level (S6)

Grid rows that matter for moderation, as marked in the reference:

- Flag Posts: TL1 and above; category moderators and moderators.
- Can hide TL0 spam posts: TL3, TL4, staff.
- Flags count towards auto-suppressing TL0 spammers: TL3, TL4, staff.
- Flagging a post immediately takes effect and hides the target post: TL4, staff.
- View content of hidden flagged posts: TL4, staff.
- Review Posts and Flags: category moderators and moderators.
- Make PMs into Official Warnings, Silence or Suspend Users: moderators.
- Approve Users, Anonymize or Delete Users: admins.

## 4. The review queue

### 4.1 Composition and access (S3)

The queue "merges all types of reviewable items in core Discourse (Users, Queued Posts, and Flags) into one consolidated review queue". Staff reach it from the Review button in the sidebar, or the header dropdown if enabled. Note from the reference: an admin is not automatically a moderator, and the queue link appears for moderators.

### 4.2 Ordering (S3, S8)

Reviewables are "scored behind the scenes and the highest priority items are shown first"; staff and higher trust level activity "produce higher priority items". S8 lists the prioritization inputs: flag type and any extra priorities, number of flags on the content, flagging accuracy of the flaggers, trust levels of the flaggers, and whether staff flagged the post.

### 4.3 Filters (S3, S10)

Quick filters by Status and by Type, plus further filter options. S10 describes filters moving to the top of the list view.

### 4.4 Action bundles (S3)

Two bundles, Yes and No, with these documented options:

- Yes (agree): agree and hide the post; agree and keep the post visible; agree and edit the post; delete the post and agree; delete the post and replies and agree; agree and silence the user; agree and suspend the user; delete the user account; agree and restore a previously deleted user's post.
- No (disagree): disagree and restore a hidden post; disagree with the flag; ignore the flag (post stays hidden if it was already hidden); delete the post and ignore the flag; delete the post and replies and ignore the flag.

### 4.5 Notes, timeline, insights (S10, S3)

Moderators can leave notes on each reviewable; notes appear in a Timeline tab with other chronological data including the flags made by users. An Insights tab shows: number of times the post has been flagged, the flagged user's trust level, the number of times the user has been flagged, and how many posts the user has written. Notes are stored in a `reviewable_notes` table (confirmed by a Discourse staff reply in the announcement thread) and can be copied to the user's profile when the User Notes plugin is enabled. The refreshed layout is gated by the "Reviewable UI refresh" setting in Admin > Experimental, per group.

### 4.6 Claiming (S10)

A staff reply in the thread states claimed items are now auto-unclaimed after an action is taken. [U] the exact claim semantics, since this is a reply rather than doc prose.

### 4.7 Who gets notified (S3)

- A personal message sent to the review queue: "a notification along with a personal message (and in some cases an email) is sent to the 3 most active moderators".
- Posts or topics sent to the queue: notifications go to all users in the moderators group, but "emails will only be sent to moderators who are watching the Moderators group".
- Default notification level for the moderators group is Tracking, changeable per moderator at `/u/my/messages/group/moderators`, or globally to Watching in the group settings.

### 4.8 Flagged private messages (S3)

A flagged PM carries a mail icon. Warning stated: "moderators will lose access to the PM once the flag is resolved, unless you add yourself to the participant list." Suggested alternative: send a new message to the user about the behavior.

### 4.9 Archiving moderator messages (S3)

Archiving a mod message in the moderator inbox "gets archived for everyone", so teams are told to agree on how long messages stay in the inbox and which kinds can be archived without informing everyone.

## 5. Reputation, sensitivity and queue visibility knobs

From S8 and S3:

- `user_accuracy_bonus`: computed from how often a user's flags were agreed with, disagreed with, or ignored; "Discourse only considers a user's last 100 flags". The Review Queue has an "Explain Score" feature that "breaks down the score formula including the `user_accuracy_bonus`".
- Flag type priority: adjustable in the Review area Settings tab.
- `hide post sensitivity`: set High to hide more readily (doc's advice when you trust users), Low to leave questionable content visible longer.
- `silence new user sensitivity`: whether a flagged new user gets silenced.
- `auto close topic sensitivity`: whether the topic gets closed.
- `reviewable default visibility`: Low (default) notifies on every flag; Medium or High "requires a stronger signal for flags to appear in the queue", meaning more flaggers, or fewer flaggers with better reputations.
- Stated limit: the auto-hide algorithm "is somewhat complex" and there is "no way to turn it off"; it can only be tuned through settings.

## 6. Trust levels

### 6.1 Names (S6, S7)

TL0 New (`newuser`), TL1 Basic, TL2 Member, TL3 Regular, TL4 Inner Circle (S6) / "Leader" (S7). TL1 is the default for invited users.

### 6.2 Promotion requirements, defaults (S7)

TL1, reading only, all-time, cannot be lost: 5 topics entered, 30 posts read, 10 minutes reading.

TL2, all-time, cannot be lost: 20 topics entered, 100 posts read, 60 minutes reading, 15 days visited (not necessarily consecutive), 1 like given, 1 like received, 3 different topics replied to.

TL3, rolling 100 days, can be lost: topics viewed at 25% of topics created in the last 100 days (capped at 500); posts read at 25% of posts created in the last 100 days (capped at 20,000); 10 different topics replied to; visited and read at least one post on 50% of the last 100 days; 30 likes given; 20 likes received; likes from at least 5 unique users; likes on at least 7 different days; no more than 5 spam or offensive flags confirmed by moderators; no suspensions or silences in the last 6 months and not currently. All-time minimums also apply: 200 topics viewed, 500 posts read.

TL4: "cannot be earned through activity. It must be manually granted by site administrators or moderators."

All requirements within a level are AND, not OR (stated in the doc's Q&A).

### 6.3 Loss rules (S7)

TL3 uses a "low-water mark" of about 90% of the promotion requirements, with a 14-day grace period after first achieving TL3 during which demotion cannot happen. A demoted user returns to TL2 and must meet the full requirements again. Promotions and demotions for TL3 are checked "once daily by a scheduled job". TL1 and TL2 are not lost through inactivity, but admins can set any trust level manually and can lock a trust level to prevent automatic changes.

### 6.4 Activity that never counts (S7)

Reading posts in PMs, replying in PMs, likes given in PMs, likes received in PMs, replies to your own topic, and multiple replies in the same topic.

### 6.5 Permission details worth copying (S6)

- Daily like limit and multiplier: 50 for TL0 and TL1, x1.5 TL2, x2 TL3, x3 TL4, no limit for staff.
- Edit own posts: 24 hours for TL0 and TL1, 30 days for TL2 and TL3, no limit TL4 and staff.
- TL0 posting allowances: 1 image, 2 links, 2 user mentions per post.
- TL3 can create tags, edit topic titles, categories and tags, edit wikis; TL4 can edit all posts, split and merge topics, close, archive and unlist topics, and bulk select topics.
- Whispers: staff only by default, group-controlled by `whispers_allowed_groups` (S5).
- Staff category exists by default and is restricted to admins and moderators; the Lounge category is no longer created on new installs as of October 2022 (S5).

## 7. User-level actions

### 7.1 Official warning (S4)

Sending a PM as a moderator can be marked an official warning. It gains staff color, the user's envelope turns red, and "a notice that the user has received an official warning will appear on the user profile for other moderators to see". The doc's advice on content: name the behavior, say what to do instead, state the consequences.

### 7.2 Silence (S4)

Silenced users are "prevented from creating new topics, posts, flags, or PMs", "prevented from liking / reacting to posts and setting custom user status", but can still read topics, reply to PMs, and message moderators. Silencing requires an end date and a reason, with an optional email explaining what would lift it.

### 7.3 Suspension (S4)

Suspended users "are prevented from logging in, and thus from completing any actions on the forums". Also requires an end date and a reason, with an optional email. The doc calls suspension the strongest recourse and suggests escalating duration on repeat.

### 7.4 Locking trust level (S4)

An alternative when a user posts too much, posts too many or inappropriate images, or abuses flags: lock the user to trust level 0, which limits number and frequency of topics and posts, prevents including too many images or links, and prevents casting flags.

### 7.5 User information available to staff (S4)

Public profile shows counts of official warnings, suspensions, flags received, and helpful flags given, plus last visited, posted, and registered. The admin page adds non-public data including registration and last-used IP address, and "IP lookups are completed locally; no data is sent outside the server."

## 8. Content approval

Site-wide (S3): first x topics or posts per user require approval (`approve post count`); all topics and posts by users outside certain groups require approval (`approve unless allowed groups`); new topics only by users outside certain groups require approval (`approve new topics unless allowed groups`).

Per category (S3): all new topics and/or all new replies can require approval, set in the category's Advanced settings > Moderation tab.

Bootstrap behaviour: a community reply in a support thread (not doc prose) says the first 50 users on a site are automatically promoted to TL1 and that `bootstrap mode min users` disables it. Marked [U] as a doc-level fact.

## 9. Pacing controls

- Slow mode (S3): a waiting period between a user's replies, with a custom duration and an automatic disable time that can be scheduled from hours to months. Editing a former post during slow mode is also blocked, so editing cannot be used to dodge the wait.
- Flag volume (S3): `max flags per day` sets a per-user daily cap, with related "flags per day multiplier" settings that scale the cap by trust level. [U] the numeric defaults; not printed on the retrieved pages.
- Topic timer (S3): schedule a close, with a notice showing when the topic will reopen.

## 10. Documented gotchas worth designing against

1. A hidden post can come back without staff action, because an author edit un-hides it; it still sits in the queue, so an "already handled" assumption is wrong.
2. A second flag on a post hidden and then edited gets no automatic path; it needs a human.
3. Flag-driven hiding is weighted by who flagged, so identical flag counts on two posts can produce different outcomes.
4. Topic auto-close can be defeated by flaggers with poor accuracy, even at a setting of 1 flagger.
5. A flagged PM's content becomes inaccessible to staff after resolution unless a staff member is added as a participant.
6. Archiving one moderator inbox message archives it for all moderators.
7. Disabling all flags removes the flag affordance entirely, which is a valid configuration for a closed, trusted group.
8. System flags cannot be edited or deleted, so any custom reason scheme has to be built as custom flags with their own wording.
9. Email can leak a flagged post if the flags land after the notification window; the doc says flagging must be "very rapid" to prevent it.

## 11. i18n, Arabic, RTL

Observed: the doc pages are served in English, with a `?tl=` language parameter visible in search results, and Part 1 links a French translation of the moderation guide ("This guide is also available in French"). A community reply in a support thread mentions a `multilingual require content language tag` plugin setting, and the same thread's reporter hit an approval error attributed to that plugin.

Not observed: any statement about Arabic locale coverage, RTL layout mirroring, or bidirectional text handling in flags, review queue, or moderator notes. Arabic and RTL behaviour for this product: [U].

## 12. Proposed place in our app (design only)

Nothing here is implemented, tested, or committed. This is a proposal for the learning-hub support surface, derived from the mechanics above. Design only.

### 12.1 Screens

- Learner-facing "Report" sheet on any shared-channel message or room note: reason chips (off-topic, inappropriate, spam, illegal, something else), optional free text, optional "message the author" path that does not create a report.
- Staff "Review" screen: one queue with a type filter (reports, held posts, held accounts) and a state filter (pending, agreed, disagreed, ignored). Each item shows target text, reporter, reporter accuracy, author trust tier, author prior reports, and a single action bar with agree/disagree variants.
- Item detail with Timeline (flags, edits, prior actions) and Notes (staff-only, copyable to the learner's record).
- Learner record panel: warnings, silences, suspensions, reports received, helpful reports given, trust tier with a lock control.

### 12.2 Data model

- `reports`: id, target_type (message, room_note, profile, dm), target_id, reporter_id, reason_code, reason_text, status (pending, agreed, disagreed, ignored), score, created_at, resolved_by, resolved_at, resolution_action.
- `report_scores`: report_id, contributor_id, weight, accuracy_bonus_at_time, reason (for the explain view).
- `moderation_actions`: id, actor_id, subject_user_id, action (warn, silence, suspend, lock_tier, delete_content, restore_content), reason, starts_at, ends_at, email_sent.
- `user_standing`: user_id, trust_tier, tier_locked, warnings_count, silences_count, suspensions_count, reports_received, helpful_reports, accuracy_bonus, last_100_report_outcomes.
- `moderation_notes`: id, target_type, target_id, author_id, body, created_at, copied_to_user.
- `held_content`: target_type, target_id, reason (first_posts, group_gate, category_gate), state (held, released, rejected), decided_by.

### 12.3 API

- `POST /reports` (target, reason, text), returns report id; rejects a duplicate report from the same reporter on the same target.
- `GET /reports?state=&type=&sort=score` for the queue, with a documented score field so the ordering is inspectable.
- `POST /reports/{id}/decision` with an action enum matching the agree/disagree bundle, recording actor, reason, and whether an email went out.
- `POST /users/{id}/actions` (warn, silence, suspend, lock_tier) requiring reason and end date for time-bounded actions.
- `PATCH /users/{id}/trust_tier` with a lock flag.
- `GET /reports/{id}/explain` returning the score inputs, mirroring the Explain Score idea.

### 12.4 Mechanisms worth adopting, one line each

- Weighted reporting by reporter accuracy over a rolling window, not a flat count.
- Auto-hide that a normal edit can reverse, with the item staying in the queue.
- Time-bounded silence that still lets the person read and talk to staff, as a step before suspension.
- A separate "held for approval" path for first posts, configurable per room, not only globally.
- Staff notes stored with the item, not in a side channel.

## 13. Unexecuted acceptance criteria

None of these have been run. They describe what would have to be true.

1. A report on a message appears in the staff queue within one refresh, with reporter accuracy and author standing attached.
2. With the auto-hide threshold set to the documented default behaviour, a report from a high-accuracy reporter hides the content and a report from a repeatedly-disagreed reporter does not, on the same content type.
3. An author edit on hidden content restores visibility and leaves the item in the queue marked as re-opened by edit.
4. A second report after that edit produces no automatic action and requires a staff decision.
5. A silenced learner cannot post, react, or report, but can read and send a message to staff; the block clears automatically at the end date.
6. A suspended learner cannot sign in; the suspension records reason, actor, and end date.
7. Held first posts do not appear to other learners until approved, and approval is recorded with actor and timestamp.
8. Every queue decision records an explainable score breakdown.
9. Staff notes are visible to staff only and survive a re-open.
10. No report path sends an email to the reported author unless a staff decision explicitly triggers one.

## 14. Open items

- [U] Numeric score thresholds behind `hide_post_sensitivity` at each level.
- [U] Default values for `max flags per day` and the per-trust-level multipliers.
- [U] Whether the 10 minute flag retraction still exists in the current release (doc text versus a 2022 reply saying it was removed).
- [U] Exact claim and auto-unclaim semantics in the refreshed queue.
- [U] Arabic and RTL behaviour anywhere in this surface.
- [U] The documented TL3 default requirements are flagged on the page as changing; the numbers above are the ones printed as current defaults on 2026-11-29.
