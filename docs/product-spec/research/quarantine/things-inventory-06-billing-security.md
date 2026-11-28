> QUARANTINED (Things Cloud scraping clause, 2026-11-29): no credit, no reuse, no retrieval. Provenance kept.

> EVIDENCE: Things billing, privacy, security. Tracking versus telemetry statements unresolved. No 2FA docs found means unknown, not absent.

# Family (d) chunk 6: Things — analytics, admin/billing, security/privacy contracts

- Product: Things 3 / Things Cloud by Cultured Code GmbH & Co. KG (Stuttgart, Germany).
- License/terms: proprietary; exact observed sources https://culturedcode.com/terms/ (Things Cloud Terms of Service, license clause quoted in d3) and this chunk's https://culturedcode.com/privacy/ (last modified 2025-07-01). Not GPL/AGPL. Ideas/docs only.
- Version pin: no version pin available; retrieved 2026-11-29.
- Testing: nothing tested by me. Source-stated behavior separated from inference [U].
- Scope: analytics, admin/billing, security/privacy only. Task-workflow mechanics are in d3; this chunk does not repeat them.

## Dedup vs held prior chunks (d1 Todoist, d2 TickTick, d3 Things)

| Mechanic         | d1/d2/d3 state                                                                                              | This chunk adds                                                                                                                                       |
| ---------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Analytics        | d3: Logbook archive only; d1+d4: Todoist Insights/Productivity/Reporting; d2+d5: TickTick focus/habit stats | Contract-level confirmation that Things has no analytics product and collects none: "No tracking, no analytics, no profiling"                         |
| Admin/billing    | d3: none (only the license clause); d4/d5: subscription contracts                                           | Things' one-time-purchase contract: per-platform pricing model, trial semantics, Apple-exclusive billing and refunds, Family Sharing, no team billing |
| Security/privacy | d3: Things Cloud ToS license clause; d4/d5: full policies                                                   | Things Cloud encryption statements, GDPR posture, privacy policy rights/retention, sync conflict model, account lifecycle                             |
| Collaboration    | d3: deprecated Contacts + no shared lists "not found in pages fetched"                                      | Definitive Q&A statements: "Things does not support real-time sharing (collaboration) of to-dos or lists at this time" (two official pages)           |

No overlap credit taken; the collaboration lines upgrade d3's absence claim from "not found" to "explicitly stated".

---

## 1. Analytics: contractual absence

Source-stated:

- Things Cloud page (https://culturedcode.com/things/cloud/), Privacy section, verbatim: "Things Cloud encrypts your data in transit and at rest, with full GDPR compliance. No tracking, no analytics, no profiling – just fast, private sync."
- Product-side analytics features (dashboards, streaks, completion stats, reporting): not found in the pages fetched (support index https://culturedcode.com/things/support/, FAQ https://culturedcode.com/things/support/articles/2967034/, cloud page). The only completion record is the Logbook (d3 section 1).
- Privacy policy (https://culturedcode.com/privacy/) does list operational collection: crash reports, OS/app version, user language, Things Cloud login state, access logs, device identifiers; anonymized server-log statistics. This is service telemetry, disclosed in the policy, and coexists with the "no analytics" marketing claim — both quoted here rather than reconciled [U].

### Proposed place in our app (design only)

- The Things contract shows "no analytics" as a marketable feature. If Learning Hub adopts a privacy-first stance, state it in one sentence on the security page and keep any telemetry enumerated in the privacy policy.

Acceptance criteria (unexecuted): (a) every telemetry event collected is enumerated in the privacy policy; (b) the marketing claim and the policy list never contradict.

## 2. Admin/billing contracts: one-time purchase, no admin surface

### 2a. Purchase model

Source-stated (https://culturedcode.com/things/support/articles/2803552/, https://culturedcode.com/things/pricing/):

- "Things 3 is a one-time purchase for each platform; there are no subscriptions." Sold separately for Mac, iPad, iPhone, Vision; Apple Watch included free with iPhone. No extra charge for multiple devices of the same kind.
- Sold exclusively through Apple's App Store ("it's not possible to buy Things outside the App Store"). Pricing mechanics: "we set a price in US Dollars, and then Apple automatically defines the price in your currency" — exact local prices are only visible in the App Store; no numeric prices on the fetched pages [U].
- Things Cloud sync is free, included with purchase and with the trial (https://culturedcode.com/things/support/articles/2803586/).
- Discounts: no bundle; no direct student or business discounts (pointed to Apple's Education program and Volume Purchase Program); periodic sales on the site (a Black Friday 30% offer was live on the fetched page).
- Family: Apple Family Sharing supported for the app purchase at no extra cost; its failure mode ("This app is no longer shared with you") is an Apple-side issue with a support article of workarounds and data-loss warnings (https://culturedcode.com/things/support/articles/9450433/): deleting the app without Things Cloud or a backup means unrecoverable data.

### 2b. Trial contract

Source-stated (https://culturedcode.com/things/support/articles/2803551/):

- Mac-only trial (iPad/iPhone/Vision trials impossible because Apple trials require IAPs or subscriptions, and Things is a one-time up-front purchase).
- 15 days from first launch, all features without limitations including sync.
- Expiry behavior: app goes into "Read-only mode"; pre-expiry data is safely stored and picked up on purchase or extension; anything entered after expiry is not saved and sync is disabled. No auto-renewals or hidden fees ("simply delete the app").
- Trial extensions granted by support on request.

### 2c. Refunds and admin roles

Source-stated (https://culturedcode.com/things/support/articles/2803552/, https://culturedcode.com/things/support/articles/2803551/):

- Refunds are exclusively Apple's: "you have to ask Apple for a refund because they handle all transactions in their App Store. We do not handle your purchase so we can't issue refunds ourselves."
- Admin/billing roles, seats, team billing, downgrade paths: none exist — there is no organization layer at all (single-user product; see section 4). Not found in the pages fetched because the concept does not exist in the product.

### Proposed place in our app (design only)

- Things demonstrates the simplest billing contract: one-time per-platform purchase + free backend sync, refunds delegated to the store. If Learning Hub sells via app stores, its own refund policy must state the store boundary as plainly as Things does.
- Trial expiry as read-only mode (keep data, block writes, disable sync) is a friendlier contract than deletion-on-expiry.

Acceptance criteria (unexecuted): (a) expired trial preserves all pre-expiry data and blocks new writes; (b) purchase flips read-only back to full access with data intact; (c) refund requests are routed to the store with no in-app refund promise.

## 3. Security/privacy contracts

### 3a. Things Cloud security statements

Source-stated (https://culturedcode.com/things/support/articles/2803586/, https://culturedcode.com/things/cloud/):

- In transit: "All data exchanged between the client (Things on your device) and the server (Things Cloud) is encrypted in transit using a 2048-bit certificate"; privacy policy names TLS.
- At rest: "All data is encrypted at rest on the server using industry-standard 256-bit AES encryption; no data is stored in clear text."
- GDPR: "Is Things Cloud GDPR (DSGVO) compliant? Yes." with regular compliance reviews claimed.
- Sync architecture (cloud page): full database stored locally per device (offline mode, syncs later); Local Push via local network broadcast when Things is running; Background Push via Apple Push Notification service; delta sync ("only the smallest possible update is sent"); conflict resolution "inspired by version control systems... everything merges to a shared consensus"; smart text sync integrating small edits into notes. Conflict rules in detail (field-level merge, last-writer-wins, etc.) are not specified on the pages fetched [U].
- Account: email + password only; "you can't use your Apple Account" (no Sign in with Apple); password change/username change flows exist; no two-factor authentication is mentioned anywhere in the pages fetched [U].

### 3b. Privacy policy

Source-stated (https://culturedcode.com/privacy/, last modified 2025-07-01):

- Legal basis: GDPR, German BDSG and TDDDG named; controller is Cultured Code GmbH & Co. KG, Stuttgart, managing director named.
- Collected: email, device info, IP, communication records; crash reports, OS, app version, user language, Things Cloud login state; to-do content plus access logs and device identifiers when syncing; content of emails forwarded to Mail to Things.
- Processors: categories named (website/support hosting, help desk, newsletters, website traffic analysis, cloud hosting, beta testing, crash reports) but no company names; processors outside the EU must "provide the necessary safeguards"; bound by instructions, no other use.
- Rights: access, correction, freezing, deletion, portability, objection with future effect; Things Cloud account and its email/content deletable from app settings. Retention: "as long as it is necessary" for the purposes, ToS enforcement, or legal obligations; legal retention periods can block full deletion; requests can be declined if they risk others' privacy or are "extremely impractical".
- Children: no knowing collection under 16 without parental consent.
- Terms add (d3 source, https://culturedcode.com/terms/): accounts unused "for an extended period of time" may be deleted with all associated content; after suspension/termination Cultured Code will try to give advance notice and a chance to export before permanent deletion.
- Complaints: privacy@culturedcode.com; regulator named (Data Protection Authority Baden-Württemberg).

### Proposed place in our app (design only)

- Sync contract worth copying: full local replica per device, delta sync, version-control-inspired automatic merge, LAN local push + APNs background push, encryption in transit and at rest with bit-level specifics published.
- Account lifecycle: publish the inactivity-deletion rule and the export-before-termination commitment in the ToS, as Things does.

Acceptance criteria (unexecuted): (a) simultaneous edits on two offline devices merge without data loss on reconnection; (b) deleting the cloud account removes to-do content and the account email; (c) privacy policy names processor categories and transfer safeguards.

## 4. Collaboration: explicit absence (upgrades d3)

Source-stated:

- Sync article Q&A: "Can I share my to-dos with others? No. Things does not support real-time sharing (collaboration) of to-dos or lists at this time." (https://culturedcode.com/things/support/articles/2803586/)
- Getting Things Q&A: "Can I share a list and collaborate with others? No. At this time, Things does not support real-time sharing of to-dos or lists." (https://culturedcode.com/things/support/articles/2803552/)
- Combined with d3 (deprecated Contacts never notifies the assignee; delegation only via Mail to Things), the single-user scope is now source-confirmed, not inferred.

## 5. Arabic/RTL observations in this chunk's pages

- No Arabic or RTL statements on any page fetched here (pricing, trial, purchase, sync, cloud, privacy). d3's NL-input language list (8 languages, no Arabic) remains the product i18n evidence; RTL layout explicitly unknown. [U]

## Source list (all retrieved 2026-11-29)

1. https://culturedcode.com/privacy/ — Privacy Policy (last modified 2025-07-01)
2. https://culturedcode.com/things/cloud/ — Things Cloud page (sync architecture, "no tracking, no analytics, no profiling")
3. https://culturedcode.com/things/support/articles/2803586/ — Syncing with Things Cloud (encryption statements, GDPR, no-collaboration Q&A)
4. https://culturedcode.com/things/support/articles/2803552/ — Getting Things (purchase model, refunds, discounts, no-collaboration Q&A)
5. https://culturedcode.com/things/pricing/ — App Store pricing mechanics
6. https://culturedcode.com/things/support/articles/2803551/ — Trying the App (trial contract)
7. https://culturedcode.com/things/support/articles/9450433/ — Family Sharing failure mode and data-loss warnings
8. https://culturedcode.com/terms/ — Things Cloud Terms of Service (account inactivity deletion; carried from d3)
