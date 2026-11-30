> QUARANTINED (Duolingo hold, 2026-11-29): no credit, no reuse, no retrieval. Provenance kept.

# Learning Hub research: Duolingo chunk 1 — Engagement mechanics and subscription tiers

Area: Duolingo (docs-only: official help center and official blog). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Sources: official Duolingo Help Center (duolingo.com/help) and official Duolingo blog (blog.duolingo.com). No version pin available; retrieved 2026-11-29. Blog posts carry publication dates, recorded per claim where they matter. [V][D]
- Sources attempted and not usable: duolingo.com/help/what-are-hearts, /hearts, /what-is-xp, /practice-hub, /what-are-gems — none exist; the slugs render the generic help landing instead of an article (what-is-xp returned empty content). Hearts/XP mechanics are therefore grounded in dated official blog posts, and their current-state status is [D] as shown. The help index page itself rendered only four links (JS-driven); article discovery went through search instead. [V]
- Exact subscription prices appear on neither the help pages nor fetched sources: [U].
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29):
  - Batch D1, 5 pages (help index, streak, leaderboards, Super, Max): 01:02:30.711–01:02:31.327 (0.62 s). [V]
  - Batch D2, 5 nonexistent slugs: 01:02:38.111–01:02:40.791 (2.68 s). [V]
  - Batch D3, 4 blog posts: 01:02:45.307–01:02:46.219 (0.91 s). [V]

## 2. What Duolingo documents

### 2.1 Streak

- Streak (flame icon) counts consecutive days with a completed lesson. Practice reminders are configurable per notification settings. [V — help/what-is-a-streak]
- Streak freeze: must be bought in advance; preserves the streak through a missed day; bought in the Shop. Streak repair: if the streak is already lost, a repair can be bought with gems. [V]
- Gems are the in-app currency (called lingots on web). [V]

### 2.2 XP and leagues

- XP is earned per lesson and drives leaderboard rank. Documented XP examples from official screenshots: new lesson +35 XP, lesson review 5 XP, Legendary lesson 40 XP, Match Madness stage 20 XP. [V — blog 2025-12-16; D — examples, not a rate table]
- Leaderboards: weekly cohort competition; top XP earners promote, bottom demote; ten leagues lowest to highest: Bronze, Silver, Gold, Sapphire, Ruby, Emerald, Amethyst, Pearl, Obsidian, Diamond. Restart Sunday afternoon/evening in the device's timezone, with a countdown in the tab. [V — help/leaderboards-and-league]
- Cohort matching: weekly grouping by similar study habits and similar time zone; competition spans courses (cohort members may study different languages). [V — blog 2023-05-03; D]
- Diamond Tournament: top 10 Diamond learners qualify (not every week); three elimination phases (Quarterfinals, Semifinals, Finals). [V — blog 2023-05-03; D]
- Social gating: leaderboards require a public profile; under-13 accounts get no social features; classroom settings can restrict them; making the profile private disables leaderboards and friends. Irregular XP gains are monitored and offenders removed. [V — help/leaderboards-and-league, blog 2023-05-03]

### 2.3 Hearts and Energy

- Hearts (old system for free learners): each mistake cost 1 heart; Duolingo states beginners were 2x more likely to run out mid-lesson. [V — blog 2025-07-03; D]
- Energy (replacement, announced 2025-07-03 as rolling out to a small number of users initially): start each day full; each lesson drains some; multiple correct answers in a row earn energy back; end-of-lesson mistake review costs no energy; full recharge in about a day ("just like Hearts"); refill via rewarded ads or gems; bonuses for perfect lessons, adding a friend, reward chests. [V — blog 2025-07-03; D — rollout state at publication; current coverage [U]]
- Super's "Unlimited Hearts" benefit is still documented in the help center; the same page notes feature tests can change what a given subscriber sees. [V — help/super-duolingo]

### 2.4 Lesson and practice types

- Path lessons: new lessons, plus review of completed nodes. Legendary levels: harder, hint-free lessons on completed nodes that turn the node gold. Side Quests: timed perfect-run lessons (stars per character). Match Madness: timed word-matching from the Leaderboards screen. Stories, DuoRadio, Adventures as immersive content. [V — blog 2025-12-16; D]
- Practice tab (barbell/dumbbell icon): Mistakes review, Words vocabulary practice, Speak, Listen, plus Stories/Radio/Adventures revisits where the course offers them; Max subscribers review Video Call and Roleplay sessions there. Published 2026-02-18 as free for all learners; an earlier official post (2025-12-16) describes the same hub as Super-gated — the free-for-all state is the newer documentation. [V — blog 2026-02-18 and 2025-12-16; D]
- Explain My Answer (in-lesson AI feedback) became free for all learners. [V — blog 2026-02-18; D]

### 2.5 Subscription tiers (as documented)

- Free: full lesson content; ads; Hearts/Energy limits as above. [V]
- Super Duolingo: no ads; Unlimited Hearts; Personalized Practice (mistake-driven lessons); unlimited attempts at Legendary challenges. Subscription start/end never affects learning progress or streak. Auto-renewing; managed on the platform of purchase; users enrolled in a Duolingo classroom cannot purchase Super; Duolingo for Business sells discounted bulk seats. Feature availability may vary due to A/B tests. [V — help/super-duolingo]
- Duolingo Max: everything in Super plus AI features Roleplay (scenario conversations with characters; documented language-pair availability list) and Video Call with Lily (iOS/Android; Android 13+; documented course list). Mobile-only purchase and use; not available on web. Family plan covers 6 users; members on unsupported courses/devices still get Super benefits. Upgrading from Super on Apple bills full Max price with a prorated Super refund; not all Super plans map to all Max plans. [V — help/what-is-duolingo-max]
- Prices: [U] on all tiers (not stated in fetched official sources).

## 3. Proposed Learning Hub design (proposal, not Duolingo documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Streak as a derived counter over daily-activity records, with two distinct protections: pre-purchased freeze (consumable, proactive) and post-loss repair (currency-priced, retroactive). [I — informed by 2.1]
- Leagues as weekly cohorts matched on behavior similarity and timezone, with promotion/demotion bands and an occasional bracket tournament at the top tier. [I — informed by 2.2]
- Mistake cost model: charge the engagement currency per mistake (Hearts) vs per lesson with earn-back (Energy); Duolingo's published reason for switching — punishing beginners' mistakes suppresses completion — is a design lesson worth carrying. [I — informed by 2.3]
- A practice hub aggregating skill-targeted session types (mistakes, words, speak, listen) separate from the main progression path. [I — informed by 2.4]
- Tier ladder: free full content with ads and limits; mid tier removes friction (ads, limits); top tier adds AI conversation features; subscription state explicitly decoupled from learning progress. [I — informed by 2.5]

## 4. Acceptance checks (proposed tests only)

- [ ] Completing one lesson on consecutive days increments the streak; a missed day without a freeze resets it. (Tests 2.1)
- [ ] A freeze bought in advance preserves the streak through the missed day; a repair bought after loss restores it. (Tests 2.1)
- [ ] Leaderboard promotion/demotion follows weekly XP rank within the cohort; restart is Sunday in device timezone. (Tests 2.2)
- [ ] A private-profile user has no leaderboards or friends. (Tests 2.2)
- [ ] Under Energy: reviewing mistakes at lesson end costs no energy; a correct-answer streak earns energy. (Tests 2.3)
- [ ] Canceling a subscription changes no progress or streak data. (Tests 2.5)
- [ ] A classroom-enrolled user cannot purchase the individual premium tier. (Tests 2.5)

## 5. Overlap with already delivered chunks

Duplicates listed, not assumed absent:

- Virtual currency + shop: Quizlet has no equivalent; Wonderspace chunks do not cover currency. No duplicate found in delivered chunks; streak mechanics themselves are new.
- Mistakes review as a feature: conceptually adjacent to Anki chunk 2's lapse handling and Quizlet chunk 1's starred-missed study, but Duolingo's mistake-review is documented as a lesson type, not scheduling; the scheduling semantics stay in the Anki chunk.
- AI conversation features (Roleplay/Video Call): Wonderspace audio chunk covers that product's audio; no duplication.
- Subscription tiering pattern (free/mid/top/family): pattern already noted in Quizlet chunk 2 and Mochi chunk 2; only Duolingo-distinct rules recorded here (classroom purchase block, Apple proration, mobile-only Max, feature-test variability).

Distinct content in this chunk: streak freeze/repair split, league ladder with cohort matching and Diamond Tournament, Hearts-to-Energy transition with rationale, XP examples, practice tab skill sessions, Super/Max documented benefits and constraints.

## 6. Source ledger (exact URLs)

Official Duolingo sources (no version pin available; retrieved 2026-11-29; blog dates inline):

1. https://www.duolingo.com/help/what-is-a-streak
2. https://www.duolingo.com/help/leaderboards-and-league
3. https://www.duolingo.com/help/super-duolingo
4. https://www.duolingo.com/help/what-is-duolingo-max
5. https://blog.duolingo.com/duolingo-energy/ (2025-07-03)
6. https://blog.duolingo.com/guide-to-duolingo-practice-hub/ (2026-02-18)
7. https://blog.duolingo.com/ways-to-practice-in-duolingo/ (2025-12-16)
8. https://blog.duolingo.com/duolingo-leagues-leaderboards/ (2023-05-03)
9. Nonexistent (reported): /help/what-are-hearts, /help/hearts, /help/what-is-xp, /help/practice-hub, /help/what-are-gems
