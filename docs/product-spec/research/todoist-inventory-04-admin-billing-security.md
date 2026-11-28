> Things-isolated replacement from bro: quarantined parts replaced by markers. Overwrites earlier copy, no added credit.

# Family (d) chunk 4: Todoist — analytics, admin/billing, security/privacy contracts [ISOLATED]

> ISOLATION NOTICE (2026-11-29): this file replaces d4 under the Things/Cultured Code quarantine ruling. Todoist evidence below is independently sourced from todoist.com and unchanged. All references to d3/Things facts are excluded in place and marked [EXCLUDED — Things quarantine 2026-11-29]; provenance is kept in retrieval-safety-ledger-2026-11-29-v2.md (culturedcode.com section). No conclusion below relies on Things material. This is an assembly exclusion, not new feature credit.

- Product: Todoist (Doist Inc. / Todoist Inc., Delaware, USA).
- License/terms: proprietary; exact observed source https://todoist.com/terms (quoted in d1). This chunk adds the security policy (https://todoist.com/security) and privacy policy (https://todoist.com/privacy, effective 2026-08-27). Not GPL/AGPL. Ideas/docs only.
- Version pin: no version pin available; retrieved 2026-11-29. Help-center articles carry "last updated" dates, quoted per section.
- Testing: nothing tested by me. Source-stated behavior separated from inference [U].
- Scope: analytics, admin/billing, security/privacy only. Task-workflow mechanics are in d1; this chunk does not repeat them.

## Dedup vs held prior chunks (d1 Todoist, d2 TickTick; d3 Things EXCLUDED per quarantine ruling 2026-11-29 — provenance kept, no reuse)

| Mechanic         | d1/d2 state (d3 column content excluded)                                                                                          | This chunk adds                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Analytics        | d1: per-occurrence completion logging in Reporting; d2: TickTick focus/habit stats; d3: [EXCLUDED — Things quarantine 2026-11-29] | Todoist's full analytics surface: Insights widgets, Productivity view (goals/streaks/Karma), Reporting activity log with export |
| Admin/billing    | d1: plan gating of features only; d2: premium gating only; d3: [EXCLUDED — Things quarantine 2026-11-29]                          | Todoist's actual plan/pricing/refund/downgrade/admin-role contracts                                                             |
| Security/privacy | d1: calendar privacy + token revocation; d2: shared-list visibility; d3: [EXCLUDED — Things quarantine 2026-11-29]                | Todoist's encryption, 2FA, SOC2, retention/deletion, GDPR rights, subprocessor contracts                                        |

No overlap credit taken: everything below is new material not present in d1/d2 except where a line explicitly says "extends d1". (Original wording referenced d3 as well; that reference is excluded per quarantine.)

---

## 1. Analytics: Insights, Productivity view, Reporting

### 1a. Insights (per-project analytics)

Source-stated (https://www.todoist.com/help/todoist/features/introduction-to-insights-mK9DieWyP, last updated 2026-11-18):

- Plan gating: Pro and Business only. On Business, admins and members see Insights; guests do not. Health and Assigned widgets are Business-only.
- Requires mobile app version 12070+ (Android) or 26.3.13+ (iOS).
- Five widgets: Health, At risk, Progress, Completed, Assigned.
- Health status values (verbatim): Excellent, On Track, At Risk, Critical, Pending. Computed from: task completions, overdue items, "overall momentum", postponement frequency, project description, section descriptions. Updates automatically once a day; manual refresh via "Updated ... ago". Each status ships with a short generated explanation.
- Progress widget: percentage = completed tasks / total tasks in the project; real-time updates; source warns the bar can move backward when scope grows.
- Assigned widget (Business): active-task count per person, flags people with zero assigned tasks; not interactive on mobile.
- Workspace overview: Pro shows Completed/Open/Progress per project under My Projects; Business shows health and progress for all team projects under the team name.

### 1b. Productivity view (personal analytics)

Source-stated (https://www.todoist.com/help/todoist/features/use-the-productivity-view-in-todoist-6S63uAa9, last updated 2026-11-11):

- Tracks total completed tasks + account join date; daily and weekly goals with defaults 5/day and 25/week (editable; 0 disables); streaks (consecutive days/weeks meeting goal) plus longest streak.
- Completed-task summary: last 7 days (Daily tab) or 4 weeks (Weekly tab), bars colored by project color, gray line marks the daily goal.
- Karma tab: points and levels earned by completing tasks on time (gamification-adjacent; recorded here because it lives inside the Productivity surface; full Karma mechanics are a separate gamification topic not in this chunk's scope).

### 1c. Reporting (activity log)

Source-stated (https://www.todoist.com/help/todoist/features/view-reporting-in-todoist-oOra6D, last updated 2026-11-24):

- Account-wide activity log, filterable by project, person, event type, workspace, date range. iOS/Android lack workspace and date-range filters (web/desktop only).
- Logged vs excluded events (source table): logged = added/edited/completed/uncompleted/deleted tasks, added/deleted comments. Excluded = label add/edit/delete, project add/edit/archive/delete. Deleting a project deletes its tasks without logging per-task deletions; Reporting cannot rebuild a deleted project (restore from backup instead; backups are paid-plan only).
- Read-only; entries cannot be removed. Deleted tasks are logged as deletions.
- History limit: 7 days on Beginner; full history on paid plans (extends d1's plan-gating note).
- Presets: All activity, My completed tasks, My favorites, Recently added tasks, Recently completed tasks.
- Export: filtered activity downloadable as a Markdown file.

### 1d. Completed-task views (semantics that shape analytics)

Source-stated (https://www.todoist.com/help/todoist/features/view-completed-tasks-in-todoist-J19h2s, last updated 2026-11-23):

- Recurring tasks: "A recurring task is one task with a shifting date, not multiple separate tasks." Completing moves it to its next date; the completion is logged in Reporting; completed occurrences are viewable in Today/Upcoming (any layout) and projects (calendar layout only); a completed recurring occurrence cannot be uncompleted (opens the live task instead).
- Completed tasks toggleable per view (project/Today/Upcoming; Today/Upcoming needs Experimental features on web); completed sub-tasks shown inside the parent's task view.
- No bulk delete-all for completed tasks; filter queries cannot match completed tasks; completed-task search does not match labels.

### Proposed place in our app (design only)

- Data model: append-only `activity_log` (actor, event_type, task_id, project_id, ts) with a documented logged/excluded event matrix; per-user goal settings (daily_target default 5, weekly_target default 25); streaks computed from the log, not stored.
- Screens: per-project Insights (progress %, completed list, at-risk list), personal Productivity (goals, streaks), account-level Reporting with export.
- API: `GET /projects/{id}/insights`, `GET /me/productivity`, `GET /activity?project=&actor=&type=&from=&to=` plus `GET /activity/export` returning Markdown.

Acceptance criteria (unexecuted): (a) project deletion does not fabricate per-task deletion rows; (b) free tier reads only the last 7 days of activity; (c) export reproduces exactly the filtered rows; (d) a recurring completion logs one event and advances the date without creating a second task row.

## 2. Admin/billing contracts

### 2a. Plans and prices

Source-stated (https://todoist.com/pricing and https://www.todoist.com/help/account-and-billing/plans/todoist-plans-pricing-and-billing-faq-Vq2z0HWL6, FAQ last updated 2026-11-12):

- Beginner $0: 5 personal projects, 3 filter views, 1 calendar account, 1-week reporting/activity history, 5 MB uploads, 10 Ramble AI sessions/month.
- Pro: $7/month or $60/year ($5/month billed yearly); 7-day free trial. 300 personal projects, 150 filters, 3 calendars, full history, 25 MB uploads, auto backups, deadlines, custom reminders, Insights.
- Business: $10/user/month or $8/user/month billed yearly ($96/user/year) plus local tax; 14-day free trial. Per-member Pro features plus: up to 500 team projects, team roles (admin, member, guest), team folders, restricted projects, centralized billing, granular team activity reports, advanced project insights, up to 1,000 members and guests, unlimited message history in Comms Beta, shared templates.
- Free team exists on any plan with lower limits (details in a Teams FAQ not fetched here [U]).
- Pro subscription is per-account: no Apple Family Sharing / Google Family Library for Pro; collaborators need their own subscription for Pro features.
- Legacy: "Todoist Premium" = old name for Pro; a Pro Legacy plan exists for a limited set of users.

### 2b. Payment methods and invoicing

Source-stated (FAQ above; https://www.todoist.com/help/account-and-billing/billing/manage-your-todoist-business-subscription-OKOguwMW, last updated 2026-11-10):

- Methods: credit/debit cards (processed by Stripe, auto-renew on), App Store, Google Play, SEPA (Europe, by request), Microsoft Store (no auto-renew). PayPal discontinued; past PayPal payments do not auto-renew.
- Business billing settings are web-app only. Changing billing currency requires canceling and re-subscribing. Billing emails: only the first payment receipt is emailed, only to the admin who upgraded; renewals are not emailed; no additional billing recipients; invoices downloadable from billing settings; past invoices cannot be retroactively updated for address/VAT changes.

### 2c. Cancellation, downgrade, refunds

Source-stated (https://www.todoist.com/help/account-and-billing/billing/cancel-a-todoist-subscription-08AmJLVkC, last updated 2026-11-19; https://www.todoist.com/help/account-and-billing/billing/request-a-refund-P1PoqD3J, last updated 2026-11-16):

- Cancel anytime; paid features stay active until the billing period ends, then the account drops to Beginner.
- Refund contract: monthly plans not refundable (except where consumer-protection law requires); yearly Pro refundable within 30 days of purchase or renewal (self-serve on web; Google Play via support; App Store only via Apple; Microsoft Store never). Yearly Business: cancel the team, then request a refund within 30 days via support with receipt/order reference; prorated mid-cycle member additions also refundable within 30 days after removing the member. Non-refundable leftovers become account credit; credit is not transferable between teams or plans.
- Pro->Business upgrade within 30 days of starting Pro: Pro payment refundable; after 30 days remaining Pro time converts to account credit.
- Downgrade loss profile (Beginner after Pro), source-stated: personal projects 300 -> 5, projects above the limit become view-only oldest-first with an exclamation icon until archived/deleted; filters 150 -> 3, extra filters kept but unopenable; activity history 7 days; backups stop (old backups kept); uploads 5 MB; already-set Pro-only fields (calendar layout, durations, time blocking, deadlines, custom/location/recurring reminders, Insights, Assist features) stay on tasks but cannot be added or edited.
- Failed renewals: Stripe retries up to 5 times over 18 days; subscription appears active during retries; all attempts failing auto-cancels to Beginner.

### 2d. Business admin controls

Source-stated (https://todoist.com/security, "Todoist Business Admin Controls"):

- Two role levels stated on the security page: admin and user (the billing FAQ states three: admin, member, guest — pages differ in granularity; both quoted here rather than reconciled [U]).
- Admins get a central control panel for billing, users, and sharing settings. Sharing settings can restrict sharing to organization members only or allow external sharing (clients/vendors). Access to shared projects must be granted by the admin from the control panel.
- A team workspace requires at least one admin; the sole admin cannot delete their account before promoting a successor or deleting the workspace (delete-account article, below).

### Proposed place in our app (design only)

- Data model: `subscription {plan, cycle, seats, status, current_period_end, pending_retry_count}` separate from feature entitlements; downgrade as scheduled entitlement change, not immediate; over-limit resources transition to view-only rather than deletion.
- Screens: web-only billing console (matches Todoist's own constraint); admin panel with role management and external-sharing toggle.
- API: entitlement check middleware reading plan; `POST /billing/cancel` with `at_period_end|immediate_refund` only inside a refund window.

Acceptance criteria (unexecuted): (a) downgrading below the project limit flips excess projects to view-only oldest-first, data intact; (b) refund endpoint rejects monthly plans and yearly plans past 30 days; (c) 5 failed retries auto-downgrade; (d) last-admin account deletion is blocked with a named successor path.

## 3. Security/privacy contracts

### 3a. Security policy

Source-stated (https://todoist.com/security):

- In transit: TLS 1.2 and 1.3, 128-bit or 256-bit depending on browser.
- At rest: AWS-hosted; projects, tasks, comments, account info, payment info stored and encrypted at rest; uploaded files encrypted at rest only if uploaded after 2016-04-11 (older files protected by AWS firewalls only). Dropbox/Google Drive attachments stay on those providers' servers under their policies.
- Reliability: automatic AWS backups with redundant copies; daily in-app backups, user-triggerable, restorable per project/task (paid feature per pricing page).
- Authentication: email/password with per-user unique salts, or Google OAuth 2.0 (Todoist never stores Google credentials). Vulnerability reporting via a bug bounty with published rules/rewards/severity.
- SOC2: pricing page states "SOC2 Type II compliant" for all plans and markets "Enterprise-grade security with SOC2 Type II certification" on Business.

### 3b. Two-factor authentication

Source-stated (https://www.todoist.com/help/account-and-billing/account/set-up-two-factor-authentication-for-your-todoist-account-Nd4X4PFl9, last updated 2026-10-29):

- TOTP via third-party authenticator apps (Authy, Google Authenticator named); 6-digit one-time passcode after email+password.
- 2FA is required again for: login, turning 2FA off, changing account email, downloading a backup, deleting the account, viewing recovery codes.
- Recovery codes issued at setup ("Copy all codes"). Enabling 2FA with log-out-everywhere mints a new API token — scripts using the old token break (extends d1's token-revocation note).

### 3c. Privacy policy

Source-stated (https://todoist.com/privacy, effective 2026-08-27):

- Roles: Todoist Inc. is data controller for personal use; data processor for organization workspaces (the organization is controller).
- Notable collection classes: registration + payment info (billing address, transaction info, tax ID, Stripe ID); GPS only when location reminders are used, with consent; AI Prompts/Outputs collected; contacts if imported.
- Verbatim AI commitment: "we do not use information we collect from you, including via artificial intelligence tools, to develop, improve, or train artificial intelligence or machine learning models."
- Sharing/subprocessors named: AWS, Microsoft Azure, Google Cloud (storage); Zendesk (support); Stripe (payments); SendGrid, Mailgun, MailChimp (email); Google LLC (analytics, opt-out via Google's add-on); AI service providers (unnamed category). Cookie table: Google Analytics 90 days; Datadog/Stripe/Zendesk/Cloudinary session-based; non-essential cookies expire within 2 years.
- Storage: processed in the US; EEA/UK transfers via Standard Contractual Clauses.
- Retention: kept "as long as necessary" per purpose-based criteria; erasure removes data from production systems, leaving an encrypted backup copy for 90 days; deletion measures make data "irrecoverable or irreproducible".
- EEA/UK rights: access (self-serve via the developer API, excluding payment info and integrations), erasure, objection, portability (structured machine-readable), correction, restriction; complaints via privacy@doist.com or EU representative DataRep (doist@datarep.com).
- Shared-ownership clause: jointly created content in shared projects is jointly owned; deleting your account or leaving transfers ownership to remaining collaborators.

### 3d. Account deletion

Source-stated (https://www.todoist.com/help/account-and-billing/security/delete-your-todoist-account-luq3xH, last updated 2026-10-15):

- Permanent and irreversible; requires password plus 2FA code if enabled. Pre-steps offered: CSV export per project, Google Sheets export extension, or full backup (paid). Team workspaces must be left or deleted first; sole admin of a never-shared workspace deletes it (removes all team data); a shared workspace requires promoting another admin first. Canceling paid subscriptions is a separate listed step.

### Proposed place in our app (design only)

- Security baseline to copy at contract level: TLS 1.2+, at-rest encryption for all user content, per-user salted credentials or OAuth, TOTP 2FA gating sensitive actions (email change, export, deletion), recovery codes, token rotation on security events.
- Privacy contract: retention schedule with explicit backup-window (e.g. 90 days), controller/processor split for team workspaces, named-subprocessor list, no-training-on-user-data clause, API-based data access for portability.
- Deletion flow: blocked states enumerated (active subscription, sole-admin workspace) before the permanent step.

Acceptance criteria (unexecuted): (a) enabling 2FA rotates the API token; (b) erasure request removes production data immediately and purges backups within the stated window; (c) deletion endpoint refuses sole-admin accounts with a specific error; (d) shared content survives a collaborator's deletion with ownership transferred.

## 4. Arabic/RTL observations in this chunk's pages

- The billing/help/security pages fetched carry no Arabic or RTL statements; language/RTL evidence stays as recorded in d1 (19 app languages, no Arabic; RTL not found in pages fetched). Nothing new observed here. [U] for anything beyond that.

## Source list (all retrieved 2026-11-29)

1. https://todoist.com/security — Todoist Security Policy
2. https://todoist.com/privacy — Privacy Policy, effective 2026-08-27
3. https://todoist.com/pricing — plans and comparison tables
4. https://www.todoist.com/help/account-and-billing/plans/todoist-plans-pricing-and-billing-faq-Vq2z0HWL6 — plans/pricing/billing FAQ
5. https://www.todoist.com/help/account-and-billing/billing/request-a-refund-P1PoqD3J — refund contract
6. https://www.todoist.com/help/account-and-billing/billing/cancel-a-todoist-subscription-08AmJLVkC — cancel and downgrade profile
7. https://www.todoist.com/help/account-and-billing/billing/manage-your-todoist-business-subscription-OKOguwMW — Business billing administration
8. https://www.todoist.com/help/account-and-billing/account/set-up-two-factor-authentication-for-your-todoist-account-Nd4X4PFl9 — 2FA
9. https://www.todoist.com/help/todoist/features/introduction-to-insights-mK9DieWyP — Insights
10. https://www.todoist.com/help/todoist/features/use-the-productivity-view-in-todoist-6S63uAa9 — Productivity view
11. https://www.todoist.com/help/todoist/features/view-reporting-in-todoist-oOra6D — Reporting activity log
12. https://www.todoist.com/help/todoist/features/view-completed-tasks-in-todoist-J19h2s — completed-task semantics
13. https://www.todoist.com/help/account-and-billing/security/delete-your-todoist-account-luq3xH — account deletion
