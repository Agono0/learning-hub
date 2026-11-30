> Things-isolated replacement from bro: quarantined parts replaced by markers. Overwrites earlier copy, no added credit.

# Family (d) chunk 5: TickTick — analytics, admin/billing, security/privacy contracts [ISOLATED]

> ISOLATION NOTICE (2026-11-29): this file replaces d5 under the Things/Cultured Code quarantine ruling. TickTick evidence below is independently sourced from ticktick.com and unchanged. All references to d3/Things facts are excluded in place and marked [EXCLUDED — Things quarantine 2026-11-29]; provenance is kept in retrieval-safety-ledger-2026-11-29-v2.md (culturedcode.com section). No conclusion below relies on Things material. This is an assembly exclusion, not new feature credit.

- Product: TickTick (appest limited / TickTick team; per ToS already held).
- License/terms: proprietary; exact observed sources https://ticktick.com/about/tos (quoted in d2) plus this chunk's https://ticktick.com/terms/subscription (Subscription Terms) and https://ticktick.com/about/privacy. Not GPL/AGPL. Ideas/docs only.
- Version pin: no version pin available; retrieved 2026-11-29.
- Testing: nothing tested by me. Source-stated behavior separated from inference [U].
- Scope: analytics, admin/billing, security/privacy only. Task-workflow mechanics are in d2; this chunk does not repeat them.

## Dedup vs held prior chunks (d1 Todoist, d2 TickTick; d3 Things EXCLUDED per quarantine ruling 2026-11-29 — provenance kept, no reuse)

| Mechanic         | d1/d2 state (d3 column content excluded)                                                                                                    | This chunk adds                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Analytics        | d2: focus_session data model + habit tracking mechanics; d1: Todoist Reporting/Insights (d4); d3: [EXCLUDED — Things quarantine 2026-11-29] | TickTick's statistics contracts: Focus Statistics surfaces and record management, Habit Review surfaces, list/task activities            |
| Admin/billing    | d2: Premium gating of features only; d1: plan gating; d3: [EXCLUDED — Things quarantine 2026-11-29]                                         | TickTick's actual Premium price, free/premium limits table, subscription terms, refund contract, gift-card team billing, expiry behavior |
| Security/privacy | d2: shared-list visibility limits; d1: calendar privacy; d3: [EXCLUDED — Things quarantine 2026-11-29]                                      | TickTick's security page, privacy policy, two-step verification, account deletion/retention                                              |

No overlap credit taken; lines marked "extends d2" point at new material only.

---

## 1. Analytics: Focus Statistics, Habit Review, activities

### 1a. Focus Statistics (pomodoro/focus analytics)

Source-stated (https://help.ticktick.com/articles/7055781966800486400):

- Surfaces: Focus Trend Chart (by year, month, week); Focus Timeline (daily focus periods distribution and length); Most Focused Time (monthly); Year Grids (year heat map, color depth = daily focus time).
- Focus Record management: add records manually (+ icon), filter by Date, Duration, or Linked Status, delete single records, bulk select, Delete All. Time-spent view switchable Day/Week/Month/Custom; focus time distribution viewable by List, Tag, or Task.
- A separate Statistics entry (avatar > Statistics > Focus tab) shows number of Pomos and Focus Duration daily and weekly.
- Focus records can be displayed as time blocks in the calendar view (View Options > Show Focus Records) — extends d2's calendar section.

### 1b. Habit Review (habit analytics)

Source-stated (https://help.ticktick.com/articles/7055781785312952320 and https://help.ticktick.com/articles/7055781805944733696):

- Per-habit statistics: Monthly Check-in Table plus Check-in Data (overall stats); a yearly heat map per habit ("More" in check-in data).
- Cross-habit statistics icon on the habit page shows check-in status for all habits. Weekly and Monthly views are mobile-app only (stated for computer: "Currently, only mobile app is supported").
- Habit Record: per-day completion status with a timeline of check-ins; optional mood and log per check-in (Habit Logs toggleable in Edit Habit).
- Habit check-ins can render in the calendar timeline (View Options > Show Habits) and in Today/Next 7 Days smart lists — extends d2.
- Missed check-ins can be logged retroactively by tapping a date in the monthly check-in calendar.
- Archive vs delete contract: archive hides a habit restorably; delete removes the habit and all check-in records permanently.

### 1c. List/Task Activities

Source-stated on the upgrade comparison page (https://ticktick.com/upgrade): "List/Task Activities" is a Premium feature. Its detail page was not fetched in this chunk [U]; d2 recorded per-occurrence habit/focus logging instead.

### Proposed place in our app (design only)

- Data model: `focus_record {id, task_id?, list_id?, tag_ids, started_at, duration_s, source: timer|manual}` with full CRUD including bulk delete — users own their stats data.
- Screens: statistics dashboard with year-grid heat map (same visual contract as both focus and habit), per-habit monthly check-in calendar with retroactive logging, trend chart with year/month/week switching.
- API: `GET /stats/focus?range=`, `GET /stats/habits/{id}/checkins?month=`, `POST /habits/{id}/checkins {date}` for retroactive logs.

Acceptance criteria (unexecuted): (a) deleting a habit deletes its check-in rows; archiving does not; (b) a manually added focus record is indistinguishable in stats from a timer record; (c) retroactive check-in on a past date updates monthly and yearly aggregates; (d) focus distribution by list/tag/task sums to total focus time.

## 2. Admin/billing contracts

### 2a. Plans and limits

Source-stated (https://ticktick.com/upgrade):

- Free: US$0. Limits (verbatim from the comparison table): 9 lists, 99 tasks per list, 1 attachment per day, 19 checklist items per task, 2 task reminders, 2 members per shared list, 5 habits, 5 countdowns; List & Kanban views; NLP; cross-platform sync; basic Eisenhower Matrix/widgets/themes.
- Premium: US$49.99/year ("Enjoy 10x Capacity"): 299 lists, 999 tasks per list, 199 attachments per day, 199 checklist items per task, 5 task reminders, 29 members, 299 habits, 299 countdowns; adds calendar views, integrations, duration, constant reminder, checklist-item reminder, List/Task Activities, subtask/template/recurring rows marked Premium [U: the fetched table rows lost their checkmark columns; treat the numeric limits as reliable and per-feature gating as partially observed]. AI features listed: MCP Servers, AI Assistant, AI Voice Capture.
- A monthly price is not shown on the fetched upgrade page [U]; subscription terms reference monthly and annual billing cycles.
- Team billing: no team plan exists; the official mechanism for "premium for the entire team" is buying gift cards (1 year of Premium each) and distributing redemption codes ("Send the card(s) to me/Group Buying"); gift cards are valid for redemption 1 year from purchase date, including after a resend.

### 2b. Subscription terms

Source-stated (https://ticktick.com/terms/subscription):

- Billed in advance, recurring monthly or annual cycles; auto-renews "under the exact same conditions" unless canceled via the account page.
- Fee changes: effective at the end of the then-current billing cycle with "reasonable prior notice"; continued use constitutes acceptance.
- Refunds (verbatim): "The Subscription fees are refundable within 14 days." On terms changes the user disagrees with: refund of "the membership period you have paid but not enjoyed within 14 days."
- Termination: immediate, without notice, for any reason including breach.

### 2c. Refund and cancellation mechanics

Source-stated (https://help.ticktick.com/articles/7055781420970541056 and the upgrade page FAQ):

- Refund window: 14 days from payment for Google Play, PayPal, Stripe purchases, self-serve via Settings > Premium Account > Order History; processed within 3 business days; status visible in order history/email. App Store purchases: only via Apple Support (developers cannot refund App Store payments). "Orders with invoices cannot be refunded." "Refunded orders do not support invoice issuance."
- Cancellation: Google Play/Stripe/PayPal via TickTick web app (Settings > Premium Account > Cancel Subscription) or on the platform; App Store only via Apple account settings.
- Payment-method changes: card updates inside the same platform; switching platforms (e.g. Stripe to Google) requires cancel + re-subscribe, with a warning that the renewal price may be higher if prices increased.
- Invoices: PayPal/Stripe orders get invoice PDFs from Order History after confirming Billing Info; App Store/Google Play invoices come from those stores.
- Expiry behavior (verbatim): "After your Premium subscription expires, all your data will be fully retained. You can continue using TickTick as a free user, though Premium features will no longer be available." No view-only/oldest-first degradation contract is stated (contrast with d4's Todoist downgrade profile).

### Proposed place in our app (design only)

- Data model: `subscription {platform: stripe|appstore|gplay|paypal, cycle, expires_at, refundable_until}` with platform-specific cancel/refund routing; `gift_card {code, redeemed_by, expires_at}` as the team-purchase primitive.
- Screens: order history doubling as self-serve refund console with per-order eligibility; billing info gate before invoice issuance.
- API: entitlement check; refund eligibility = now <= refundable_until AND no invoice issued.

Acceptance criteria (unexecuted): (a) refund button hidden after 14 days and for invoiced orders; (b) an invoiced order cannot be refunded and a refunded order cannot be invoiced (mutual exclusion); (c) expiry retains all data and only removes entitlements; (d) gift card redemption applies 1 year of Premium immediately and expires 1 year from purchase.

## 3. Security/privacy contracts

### 3a. Security page

Source-stated (https://ticktick.com/about/security):

- AWS-hosted (United States) with firewalls; "User data, including task details, account information and payment details, are all stored and encrypted at rest."
- Reliability: automatic backups on AWS "with the capability of providing point-in-time recovery"; manual backup on the web at any time (extends d2's backup/import section).
- Breach notification: users notified via official notifications or email within 72 hours of becoming aware of a qualifying breach.
- Ownership: "TickTick reserves the right to hold onto the data and not turn it over to any third parties... you retain all rights to your data."
- In-transit: privacy page states "SSL protocol secures all data and information transmitted."

### 3b. Privacy policy

Source-stated (https://ticktick.com/about/privacy):

- Collected: name/email at registration; aggregated anonymous usage data; browser/device info; location only after background location access is enabled (Location Reminder feature); avatar; AI interaction data (text, audio, transcripts, conversation history, in-conversation actions) only after initiating an AI feature; conversation history retained for the conversation's lifecycle and viewable/deletable by the user.
- AI clause: third-party AI providers process inputs "strictly limit[ed]... to the delivery of the specific feature, ensuring that your data is not used for any purpose unrelated to that feature, nor used to train our models."
- Sharing: "TickTick will never sell your personal data to a third party, and we will never share data with third parties without your permission"; third-party services/hosting partners used "when absolutely necessary" are described as GDPR-compliant.
- Retention (verbatim): "We keep the information until you delete your account, and the information will keep in our backup archives for 90 days after the account is deleted. For subscriptions and transaction records, we retain this information after the account is deleted."
- No named subprocessor list, no cookie table, no EEA-rights enumeration beyond the GDPR-compliance statement; DPO/contact is support@ticktick.com. Compare d4's Todoist policy which names vendors and rights explicitly (same-family comparison, not a judgment).
- Policy changes: rights will not be reduced "without your explicit consent"; significant changes get prominent notice including email.

### 3c. Two-step verification

Source-stated (https://help.ticktick.com/articles/7307588296744370176):

- Two methods: Email Verification Code (6-digit) or Authenticator App (TOTP; Google/Microsoft Authenticator named, QR or manual code). Backup codes downloadable.
- Required for: login, linking an account, changing linked account info, deleting the account.
- Platform constraints: cannot be enabled from the Mac or PC apps directly (web first); requires minimum app versions iOS 7.4.50, Android 7.4.5.0, Windows 6.1.30, macOS 6.1.20, Linux 6.0.20; older versions can no longer log in.
- Account recovery: locked-out users email support from the linked address with proof (Premium receipt, registered phone, nickname, last device) — a manual identity-verification path, not self-serve.

### 3d. Account deletion

Source-stated (https://help.ticktick.com/articles/7136181511681736704):

- Self-serve: Settings > Avatar > Nickname > Delete Account (mobile) or Avatar > Settings > Account > Manage Account > Delete Account (web).
- Post-deletion: personal information kept in backup archives 90 days; subscription and transaction records retained beyond deletion (matches privacy policy).
- Official multi-account merge workaround: back up the account to cancel, import the backup into the retained account (extends d2's backup/import section).
- Login device management exists on web ("Login Devices" under Account, per Sign Up and Log In article https://help.ticktick.com/articles/7055781436309110784).

### Proposed place in our app (design only)

- Security contract baseline: at-rest encryption statement, 72-hour breach notification commitment, self-serve deletion with a stated 90-day backup window, two 2FA methods plus backup codes, minimum-version enforcement for auth changes.
- Privacy page: plain-language per-feature data collection list (the TickTick style: what is collected per feature and why), an explicit no-sale/no-training clause, and a deletion/retention table.

Acceptance criteria (unexecuted): (a) deletion keeps backups 90 days then purges; transaction records excluded from purge; (b) 2FA required for account deletion and account-linking changes; (c) backup codes work when other methods fail; (d) location is collected only after background access is granted.

## 4. Arabic/RTL observations in this chunk's pages

- None of the pages fetched here (upgrade, subscription terms, privacy, security, statistics, account articles) mention Arabic or RTL. d2 already records TickTick's i18n evidence including the alternate-calendar option with Hijri; nothing new observed here. [U] beyond that.

## Source list (all retrieved 2026-11-29)

1. https://ticktick.com/about/privacy — Privacy Policy
2. https://ticktick.com/about/security — Security page
3. https://ticktick.com/terms/subscription — Subscription Terms
4. https://ticktick.com/upgrade — Premium pricing and free/premium limits
5. https://help.ticktick.com/articles/7055781420970541056 — Payment and Upgrades (refunds, invoices, cancellation)
6. https://help.ticktick.com/articles/7055792921664028672 — FAQ (billing/gift cards, platform switching)
7. https://help.ticktick.com/articles/7055781966800486400 — Focus Statistics
8. https://help.ticktick.com/articles/7055781785312952320 — Habit Review
9. https://help.ticktick.com/articles/7055781805944733696 — Better Achieve Habits (recording methods, archive vs delete)
10. https://help.ticktick.com/articles/7307588296744370176 — Two-Step Verification
11. https://help.ticktick.com/articles/7136181511681736704 — Delete Account
12. https://help.ticktick.com/articles/7055781436309110784 — Sign Up and Log In (login devices)
