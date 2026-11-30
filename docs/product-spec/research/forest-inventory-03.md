> EVIDENCE: Forest, docs only. An Arabic store page does not prove an Arabic UI.

# Chunk 03 — Forest (focus tools lane)

- Lane: forms/quizzes and focus tools (learning-hub research)
- Retrieval date: 2026-11-29 (Africa/Cairo)
- License check: Forest is proprietary software by Seekrtech Co., Ltd. Terms URL: https://forestapp.cc/terms/ (retrieved 2026-11-29 01:31 EET). Quoted line: "The Service and its original content (excluding Content provided by users), features and functionality are and will remain the exclusive property of Seekrtech Co,. Ltd. and its licensors." Also: "You may not copy, modify, distribute, sell or lease any part of our Service or included software, nor may you reverse engineer or attempt to extract the source code of that software". Research used official public pages only (forestapp.cc including its published llms-full.txt, terms, privacy policy index, official App Store listing). No source code read.
- Overlap caution: nothing here is claimed new or distinct for learning-hub; the peer holds earlier chunks we cannot check. Comparisons marked candidate/unverified.

## Sources (all retrieved 2026-11-29)

1. https://www.forestapp.cc/llms-full.txt (official product summary published by Forest)
2. https://forestapp.cc/ (homepage)
3. https://forestapp.cc/terms/ (Terms and Conditions, last updated 2018-04-25 per page)
4. https://forestapp.cc/privacy/ (privacy policy index page)
5. https://apps.apple.com/us/app/%D8%AD%D8%A7%D9%81%D8%B8-%D8%B9%D9%84%D9%89-%D8%AA%D8%B1%D9%83%DB%8C%D8%B2%D9%83-forest/id866450515?l=ar (Arabic App Store listing)

## Feature 1: Core focus timer loop

Behavior (as documented):

- User picks a focus length and a tree species. A virtual tree grows in real time during the session.
- If the user switches to another app mid-session, the tree dies. Completed sessions add the tree to a visible forest, a living record of focused time.
- Dead trees stay visible in the forest "as an honest record of the journey"; failed sessions are not hidden.
- Launched on iOS 2014-05-10; claims 60M+ users; core focus experience works fully offline (timer, tree growth, local stats), syncing to the account when back online.

Parameters / limits / data fields:

- Session attributes: focus length, tree species, outcome (grown/dead), tags (see Feature 6).
- [U] Exact min/max session length not stated in fetched pages.

## Feature 2: Deep Focus mode (app blocker)

Behavior (as documented):

- A stricter mode that blocks non-allowlisted apps during a session; attempting to switch redirects the user back to Forest.
- Cannot be toggled off mid-session; the only exit is tapping "Give Up", which kills the tree.
- Free on every tier. Without Deep Focus, switching apps has no consequence (recommended on for strictness).

Parameters / limits / data fields:

- Plus adds a customizable App Allowlist (apps allowed during Deep Focus).
- Documented examples of blockable apps: Instagram, TikTok, X, Reddit, YouTube, "or any other app you choose".

## Feature 3: Focus pauses

Behavior (as documented):

- Pro/Plus only: pause mid-session; each pause lasts up to 5 minutes; the tree is safe during a pause.
- Pause can be disabled in settings for strict end-to-end sessions. Free tier has no pause.

## Feature 4: Time Guard (screen time scheduling)

Behavior (as documented):

- Recurring scheduled windows when chosen apps are blocked (e.g., no social media 9-5, no feeds before bed).
- Schedule-based, not session-based; complements in-session Deep Focus. Plus extends it with multi-app scheduling.

## Feature 5: Plant Together / Focus Room (group focus)

Behavior (as documented):

- Synchronized group sessions: create a room, invite friends via a code; everyone plants the same tree.
- Cross-platform: iOS and Android users join the same room.
- Shared stake: if one person gives up, everyone's tree dies ("cooperative accountability").
- Requires internet (unlike solo core focus).

## Feature 6: Gamification economy, tags, and analytics

Behavior (as documented):

- Coins: earned from focus sessions; spent on ambient sound tracks and on triggering real-tree planting; Plus has an always-on 3x coin boost.
- Focus Challenge: daily and monthly missions; daily missions reward coins and items; monthly arcs build toward a signature tree.
- Focus Tags: labels per session (defaults Study, Work, Writing; custom tags Pro/Plus); analytics filterable by tag and tree species.
- Focus Analytics: total focused time, patterns by day/week/month, streaks, breakdowns by tags and species, and the visible forest view.
- Ambient Sounds: layerable focus audio (rain, cafe, meadow, forest); individual tracks purchasable with coins; Plus gets rotating seasonal access.
- Seasonal Events: themed event tracks (Spring Focus Season, World Earth Day, holidays) with exclusive species and soundscapes; Plus has a VIP event tier.

## Feature 7: Real trees (charity link)

Behavior (as documented):

- Partner: Trees for the Future (US nonprofit). Over 2 million real trees funded since 2014 across five sub-Saharan African countries (Kenya, Senegal, Tanzania, Uganda, Cameroon) via the Forest Garden Program (farmer agroforestry training).
- Pro and Plus users spend earned coins to trigger a real tree; Forest covers the planting cost from app revenue.
- Limit: up to 5 real trees per account.
- Verification: in-app planting record per user; TFtF publishes sponsorship and regional impact reports; per-tree GPS verification is NOT available.

## Feature 8: Free vs Plus vs Pro (pricing model)

Behavior (as documented):

- Free: Focus Timer with tree planting, Deep Focus (app blocker), Time Guard scheduling, Mindful Space (one soundscape), Plant Together, Focus Tags, Focus Challenge, basic analytics. Occasional ads, never during active focus sessions; ads can also earn in-app rewards.
- Plus (subscription): custom app allowlists, focus pauses (5-min cap), custom tags, advanced analytics, all seasonal/exclusive species, full soundscape library, 3x coin boost, VIP event tier, ad-free. Free trial available; cancel anytime; canceling keeps all past sessions/trees/history.
- Pro (legacy one-time purchase): no longer sold; existing users keep status.
- [U] Exact Plus price: "varies by region and platform" (check store listing).

## Feature 9: Platforms and sync

- iOS (iPhone/iPad full app), Android (full app), Chrome and Firefox browser extensions (Deep Focus + timer for desktop browsing).
- Account, focus history, and forest sync across platforms.
- Offline: core focus (timer, tree, local stats) works offline; group focus, challenges, shop, events, and real-tree planting need internet; data syncs when back online.

## Arabic / RTL / i18n behavior (observed evidence only)

- The official privacy policy index offers an Arabic version (Arabic listed among English, Japanese, Spanish, German) (source 4).
- An Arabic App Store listing exists with a localized app name (source 5).
- [U] Whether the in-app UI is Arabic-localized or RTL-mirrored is not stated on fetched pages. The help center surfaced publicly in zh-CN (traditional Chinese); Arabic help articles not observed.
- [U] Hijri calendar support: not documented anywhere in fetched sources.
- [U] Diacritic search: not applicable/documented (no search feature documented).

## Proposed place in our app (design only, not implemented)

- Screen: focus timer with a growing-tree (or growing-progress) visual tied to session completion; failure leaves a visible dead record instead of hiding it.
- Mechanic: commitment device — block distracting apps during a session with no mid-session opt-out except an explicit "give up" that costs the session's stake; optional allowlist; optional 5-minute pause as a paid/advanced feature [OS-level blocking capability on our target platforms is unverified — platform APIs differ (iOS Screen Time API vs Android Accessibility/UsageStats), candidate constraint].
- Mechanic: group focus rooms where one person's quit kills everyone's tree (shared-stake accountability); invite via room code.
- Mechanic: focus tags on sessions + analytics (day/week/month patterns, streaks, breakdown by tag); visible history forest/timeline.
- Mechanic: coin economy earned from focus, spendable on cosmetics/sounds and on a real-world donation trigger with a per-account cap and in-app record.
- Mechanic: scheduled recurring app blocks (Time Guard pattern) separate from session-based blocking.
- Offline-first focus sessions with later sync; online-only for social features.

## Acceptance criteria (unexecuted — design verification only)

- [ ] Starting a focus session requires choosing a length (and optionally a tag/visual reward).
- [ ] Leaving the app mid-session without pause marks the session failed and leaves it visible in history.
- [ ] Optional strict mode prevents switching apps; only an explicit give-up exits early.
- [ ] Group room: all participants share one outcome; one quit fails the group session.
- [ ] Coins accrue per completed session and can be spent on at least one cosmetic and one donation-type reward.
- [ ] Analytics show streaks and per-tag breakdowns for day/week/month.
- [ ] Core timer runs fully offline and syncs on reconnect.

## Gaps / unverified

- [U] Exact session length bounds, coin earn rates, allowlist size limits (not in fetched pages; help center had an SSL fetch failure: https://help.forestapp.cc/en/).
- [U] In-app Arabic/RTL UI and Hijri support (only Arabic privacy policy + Arabic store listing observed).
- [U] Exact Plus pricing (region/platform dependent per official FAQ).
