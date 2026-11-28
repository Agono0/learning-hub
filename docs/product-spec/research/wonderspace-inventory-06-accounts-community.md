# Wonderspace — Chunk 06: Accounts, Plans, Sharing and Community

> Assembly label: this is the final file and supersedes earlier 322 and 373 line copies. Stale terms and refund claims were removed upstream. Checkout, tax, renewal and practical refund behavior remain unknown. Pricing and terms are source-observed, not checkout or legal verification.

Docs-only research for the Learning Hub feature spec. Area: how a person gets an account, what
the plans are and how they are billed, how content is shared outward, and the community surfaces
around the product.

Assembly notes for this chunk:

- Covers area F (Accounts, Plans, Sharing, Community). Section ids A-01 … A-11.
- Kept deliberately short. Per review, thin areas get documented facts, a short proposal, and
  only those tests that follow from a documented claim. Speculative test matrices have been cut.
- Cross-references: chunk 01 §1.2 owns the account gates on product panels; chunk 02 §B-10 owns
  the creator programme and takedown path; chunk 02 §B-06 owns the live-background budget pill;
  chunk 05 §E-01 owns the analytics paywall. This chunk owns the account, billing and outward
  sharing surfaces.
- No repository, branch, PR or implementation-status claim.

## Evidence conventions

| Tag                | Meaning                                                                           |
| ------------------ | --------------------------------------------------------------------------------- |
| `[OBS 2026-11-29]` | Observed live, logged-out Chrome, 1280x720, 29 Nov 2026. Quoted strings verbatim. |
| `[DOC <date>]`     | Vendor-published, dated.                                                          |
| `[INF]`            | Inferred design idea or data-model hint. Proposal only.                           |
| `[UNK]`            | Unknown or inaccessible; reason given.                                            |

---

# A-01. Account creation

## A-01.1 The sign-up surface

**Behavior/UX** `[OBS 2026-11-29]` — The sign-up dialog is reached from `Sign Up` in the left
rail, from `Get Started Free` on the pricing page, and from every gated panel. Its title is
`Join for Free & Unlock`, followed by four bullets — `Advance Focus Tracking`, `Todo Lists`,
`Custom Backgrounds`, `Personalised Stats & Analytics`, `and many more...` — then a form with
`Enter Your Username`, `Email`, `Password`, `Confirm Password`, two show/hide password toggles,
a consent line ("By signing up, you agree to and accept our Terms & Conditions and Privacy
Policy"), a primary `Sign Up` button, and `Already a member? Login`.

**Testable detail** `[OBS 2026-11-29]`

- Username, not just email: the account has a display identity separate from the login identity.
- Password is entered twice with an independent visibility toggle on each field.
- Consent is a passive line with inline links, not a checkbox.

**Acceptance checks (proposed tests)**

- [ ] Username uniqueness is enforced with a clear message, and the allowed characters are stated before submission.
- [ ] A failed signup preserves everything already typed, and `Login` is reachable without losing it.
- [ ] Consent links resolve, and the account cannot be created without the consent line being shown.

## A-01.2 Social sign-in

**Documented** `[OBS 2026-11-29]` — The privacy policy (last updated 11 December 2023) states:
"The Company allows you to create an account and log in to use the Service through the following
Third-party Social Media Services: Google, Facebook, Instagram, Twitter, LinkedIn, TikTok."

**Behavior/UX** `[UNK]` — No social buttons were present in the sign-up dialog observed on
29 Nov 2026. The policy lists six providers; the UI showed none. Either the buttons appear only
in another state (a separate login view, a mobile layout, a region) or the policy is stale
relative to the product.

**Acceptance checks (proposed tests)**

- [ ] The privacy policy's list of identity providers matches what the sign-in UI offers.
- [ ] A social and a password sign-in for the same email resolve to one account, or the product says they do not.

---

# A-02. What the policy says is collected

**Documented** `[OBS 2026-11-29]`, privacy policy text:

- Personal Data: `Email address`, `Usage Data`, `Geographical Information`.
- Usage Data includes IP address, browser type and version, pages visited, time and date, time
  spent on pages, unique device identifiers, and for mobile: device type, unique device ID, IP,
  operating system, browser type, plus "other diagnostic data".
- Cookies: defined in the policy as files containing "details of Your browsing history on that
  website among its many uses".
- The company is `WonderSpace Inc.` and the country of the policy is `Singapore`.

**Testable detail**

- Three declared categories of personal data, one of which is location at the "Geographical
  Information" granularity (the policy does not say whether this is coarse or precise).
- The policy is dated December 2023, older than several product changes referenced elsewhere in
  this research (the last dated vendor post is June 2025).

**Acceptance checks (proposed tests)**

- [ ] Every category of data the product collects appears in the policy, including anything added after the policy date, with location granularity stated.
- [ ] Local storage used by a logged-out workspace is disclosed alongside cookies.

---

## A-02.1 The terms, read

`[OBS 2026-11-29]` — `/terms` was read through the browser on 29 Nov 2026 (the fetch tool received
a compressed body it could not decode). The page is `TERMS AND CONDITIONS`, `Last updated
October 19, 2023`, naming the operator as `WonderSpace Inc`, doing business as WonderSpace, with
contact `help.wonderspace@gmail.com`. Four sections matter for a spec:

- **Eligibility.** Users must be at least 13; minors need a parent or guardian's permission and direct supervision.
- **Registration.** The person keeps their password confidential and is responsible for all use of the account. The company reserves the right to remove, reclaim or change a username it considers inappropriate.
- **Purchases.** Accepted forms of payment are `Visa`, `Mastercard`, `PayPal`, `American Express`, `Stripe`. "Sales tax will be added to the price of purchases as deemed required by us. We may change prices at any time. All payments shall be in US dollars."
- **Cancellation.** "All purchases are non-refundable. You can cancel your subscription at any time by logging into your account. Your cancellation will take effect at the end of the current paid term." Unsatisfied customers are pointed to the support email.

The social-media section also states that the product may access an email address book or device
contacts linked through a third-party account "solely for purposes of identifying and informing
you of those contacts who have also registered".

Two dated facts, stated side by side without inference: the terms are dated October 2023, and
the pricing structure in A-03.1 is the current page. Separately, the terms state that all purchases
are non-refundable; the pricing page says nothing about refunds either way.

**Acceptance checks (proposed tests)**

- [ ] Cancellation and refund terms are reachable from the checkout, not only from the footer.
- [ ] The currency and tax treatment stated in the terms match what the checkout charges.
- [ ] Any access to a person's contacts is opt-in and named where the person can see it.

---

# A-03. Plans and billing

## A-03.1 The three tiers

All three billing cadences were read on 29 Nov 2026. `Pay Annually` is the default tab; `Pay Monthly`
and `Pay Weekly` were selected and read in the same session.

**Annual (default tab)** `[OBS 2026-11-29]`:

| Tier      | Headline                                                                               | Annual price               | Reference price    | Discount         | Feature list as printed                                                                                                                                                                                    |
| --------- | -------------------------------------------------------------------------------------- | -------------------------- | ------------------ | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Free      | "The starter pack needed to build your own cozy, productivity workspace for deep work" | `$0 /mth billed yearly`    | —                  | —                | `Limited Todos`, `Limited Track Sessions`, `45 Mins/day Live Background`, `No Advance Analytics`, `No Cloud Sync`                                                                                          |
| Unlimited | "Unlock the full capabilities of WonderSpace and see your performance 10x 🚀"          | `$4.99 /mth billed yearly` | `U.P. $7.99 / mth` | `Annual 38% off` | `All Pro Plan features`, `Advance Time Tracking Features`, `Unlimited Track Sessions`, `Unlimited Custom Live Backgrounds`, `Unlimited Journal Entries`, `Premium Analytics`, `Cloud Sync Between Devices` |
| Pro       | "If you're looking to be more productive, Pro is a great investment in yourself ✨"    | `$3.99 /mth billed yearly` | `U.P. $5.99 / mth` | `Annual 33% off` | `10 Track Sessions`, `Unlimited Live Backgrounds`, `Unlimited Todos`, `Premium Ambient Sounds`, `Preference Customizations`                                                                                |

Layout note: `Unlimited` is presented in the centre column and is visually the promoted tier,
while `Pro` is to its right and cheaper. The two paid tiers are therefore ordered by price in the
marketing layout but not by capability, since Unlimited includes "All Pro Plan features".

**Testable detail** `[OBS 2026-11-29]`

- Three billing cadences; the annual one is preselected.
- Discount percentages are stated against a "U.P." (usual price) that is itself monthly.
- The Free column lists what you do _not_ get (`No Advance Analytics`, `No Cloud Sync`) alongside what you do.
- "Advance" is spelled without the trailing "d" throughout, in both the pricing page and the upsell dialog.

**Monthly tab** `[OBS 2026-11-29]` — `Free $0 /mth billed monthly`; `Unlimited $7.99 /mth billed monthly`,
`Monthly 33% off`, `U.P. $11.96 /mth`; `Pro $5.99 /mth billed monthly`, `Monthly 25% off`,
`U.P. $7.96 /mth`.

**Weekly tab** `[OBS 2026-11-29]` — `Free $0 /week billed monthly`; `Unlimited $2.99 /week billed monthly`;
`Pro $1.99 /week billed monthly`. Neither paid tier carries a discount badge or a `U.P.` price on
this tab.

Two arithmetic facts worth recording, because they explain the numbers rather than merely
repeating them: each monthly `U.P.` is exactly four weekly payments (`$2.99 x 4 = $11.96`,
`$1.99 x 4 = $7.96`), and each annual figure is the discounted monthly price
(`$4.99 / $7.99 = 37.5%`, printed as 38%; `$3.99 / $5.99 = 33.4%`, printed as 33%).

The Free column's weekly label reads `/week billed monthly`, which mixes the two units; the
paid columns do not. Recorded as a copy inconsistency in the observed page, not as a
pricing-model claim.

**Testable detail** `[OBS 2026-11-29]`

- Three billing cadences; the annual one is preselected.
- Discount percentages are stated against a "U.P." (usual price) that is itself monthly.
- The Free column lists what you do _not_ get (`No Advance Analytics`, `No Cloud Sync`) alongside what you do.
- "Advance" is spelled without the trailing "d" throughout, in both the pricing page and the upsell dialog.

**Acceptance checks (proposed tests)**

- [ ] Every price is labelled with both its unit and its billing cadence, and no column mixes them.
- [ ] The reference price and the discount percentage are consistent arithmetic.
- [ ] Each cadence shows the amount actually charged for that period, not only a per-month equivalent.
- [ ] Tier ordering in the layout does not imply a capability order that contradicts the feature lists.
- [ ] A person can tell, without arithmetic, which paid tier includes the other.

## A-03.2 What the tier boundaries actually are

`[INF]` Reading the three lists together, the paid boundary is drawn in four places: session
count, live-background time, todo count, and analytics depth. Two of those limits are stated with
numbers (`10 Track Sessions`, `45 Mins/day`), two are stated only as adjectives (`Limited Todos`,
`Limited Track Sessions` on Free). Chunk 04 and chunk 05 record the consequences.

**Acceptance checks (proposed tests)**

- [ ] Every limit is either a number in public copy or a number shown in the product when reached; "Limited" alone is not sufficient.
- [ ] The same limit is described identically on the pricing page, in the upsell dialog and in the product.
- [ ] Downgrade behaviour is stated for each limit.

---

# A-04. Sharing outward

## A-04.1 What was observed

**Behavior/UX** `[OBS 2026-11-29]` — The left rail carries a `share` icon and the workspace
carries a button whose accessible name is `Open sharing options`; the panel headers repeat an
`ios_share` icon. Activating `Open sharing options` in this session produced no dialog, sheet or
popover in the page (no visible dialog, no populated popover), which is consistent with a call to
the browser's native share sheet that this environment could not present.

**Documented** `[DOC 2024-06-19]`, `[DOC 2024-06-24]`, `[DOC 2024-07-09]`, `[DOC 2024-07-19]` —
the vendor's theme announcements distribute live themes as `https://www.wonderspace.app/share/<videoId>`
links. Chunk 02 confirmed that such a URL loads the workspace with that theme applied.

So the share mechanism that is _documented and verifiable_ is a URL that encodes a theme, not a
social share sheet.

**Acceptance checks (proposed tests)**

- [ ] A shared link opens the same state it encodes, for a person who has never used the product.
- [ ] The shared state does not carry the sharer's private data (no name, no stats, no account reference).
- [ ] If a native share sheet is used, its absence (unsupported browser) leaves a copyable link rather than a dead control.
- [ ] The control states what it will share before it shares.

**Data-model hint (proposal)** `[INF]` — `ShareToken { slug, payload:{ themeId? , configHash? }, createdBy?, createdAt, revokedAt? }`.
A share link should encode a _state_, not a person.

## A-04.2 Sharing a session or a result

`[UNK]` — No public evidence of sharing a focus result, a streak or a stats summary. The
`ios_share` icons in panel headers suggest sharing is offered for themes and possibly playlists,
not for personal data.

**Acceptance checks (proposed tests)**

- [ ] If personal results become shareable, the image or link is generated from an explicit choice of what to include.
- [ ] Sharing a result never exposes the underlying session list, task titles or journal text by default.

---

# A-05. Notifications

**Documented** `[DOC 2024-07-03]` — "We're excited to introduce our new notification system
accessible directly from our workspace! You can now get a bird's eye view of our latest feature
updates, theme additions and bug fixes by clicking the bell icon at the top right corner of our
workspace. We also save the latest update viewed so no fret getting unnecessary pings!"

**Behavior/UX** `[OBS 2026-11-29]` — The bell carries a superscript count (`0` when nothing is
unread) and sits in the utility bar alongside `Remove Ads`, two unlabelled counters, `Report a
bug`, `Send feedback` and `Enter fullscreen`.

**Testable detail**

- The feed is announcement-shaped: feature updates, theme additions, bug fixes. It is not a
  personal notification centre.
- Read state is stored per person, at least at the "latest viewed" granularity.

**Acceptance checks (proposed tests)**

- [ ] The unread count reflects the feed and reaches zero after reading.
- [ ] Reading is idempotent: reloading does not resurrect read items.
- [ ] Announcement types are distinguishable in the feed.
- [ ] Announcements never impersonate a personal alert (for example, a timer completion).

---

# A-06. Feedback channels

**Behavior/UX** `[OBS 2026-11-29]` — Three separate channels, none of them in-product forms:

- `Report a bug` (`🐞`) in the utility bar.
- `Send feedback` (`📝`) in the utility bar.
- `Feedback` at the bottom of the Music panel, and a `plus-circle` in the same panel's rail, both
  pointing at `https://forms.gle/Ybu18SEYEQJevf4o6`.
- `help.wonderspace@gmail.com` and a Discord invite are named in vendor posts and on the creator
  page `[DOC 2024-06-22]`, `[OBS 2026-11-29]`.

**Testable detail**

- Bug and feedback are separate affordances but, as far as this research could observe, both
  leave the product.
- The same Google Form serves both playlist submission and general feedback (chunk 03 §C-04.2).

**Acceptance checks (proposed tests)**

- [ ] A bug report captures the surface, build and browser automatically, and states where it goes before submission.
- [ ] Bug and feedback do not both funnel into one undifferentiated form.

---

# A-07. Community surfaces

**Behavior/UX** `[OBS 2026-11-29]` — The left rail carries four social links — YouTube
(`youtube.com/@wonderspaceHq/shorts`), Instagram (`instagram.com/wonderspace.app/`), X
(`twitter.com/wonderspaceApp`), TikTok (`tiktok.com/@wonderspace.app`) — plus a persistent
`Join the WonderSpace Discord` link (`discord.gg/SEw6BeYQK2`) pinned bottom-left.

**Documented** `[DOC 2024-12-18]` — "Join our Discord community to share your feedback, and
feature requests, report bugs and make friends with other users!"
`[DOC 2025-03-16]` — same invitation repeated.

**Testable detail**

- Discord is positioned as the community and feedback venue, alongside a separate bug channel.
- Social links are icon-only, with accessible names (`WonderSpace on YouTube` and so on).

**Acceptance checks (proposed tests)**

- [ ] No core function, including support and bug reporting, requires membership in a third-party community.

---

# A-08. The Focus Tournament

**Documented** `[DOC 2025-06-05]` — "To win, simply track your focus time on WonderSpace as
usual after signing up via the link above. Challengers will then be ranked by their focus time
for the tournament period." And on privacy: "To ensure accountability and fair play, a message
will also be published to our Discord channel whenever you start and complete a focus session.
For privacy, only your focus duration and Discord handle will be revealed in the Discord server."

This is the only documented social feature in the product, and it is instructive for two reasons:

1. The competition metric is the same number the product already records, so no new tracking was
   needed — the event stream for session start and completion was enough.
2. The privacy design is explicit and minimal: duration plus handle, nothing else. It is stated
   in the same sentence as the feature, not in a separate policy paragraph.

**Acceptance checks (proposed tests)**

- [ ] A social or competitive feature publishes only the fields it names, and the list of fields is visible to the participant before opting in.
- [ ] Participation is opt-in per event and revocable.
- [ ] The published message contains no task titles, no journal text and no account identifiers beyond the stated handle.
- [ ] Rankings are computed from the same records the person sees in their own stats, so a participant can verify their own score.

---

# A-09. Data model (proposal, area F)

Short by design; only what the documented facts require.

```
Account        { id, username, email, identityProviders[], createdAt, consentAcceptedAt, consentVersion }
Subscription   { accountId, tier:'free'|'pro'|'unlimited', cadence:'weekly'|'monthly'|'annual',
                 priceMinor, currency, referencePriceMinor?, startedAt, renewsAt?, cancelledAt? }
ShareToken     { slug, payload, createdBy?, createdAt, revokedAt? }
Announcement   { id, kind:'feature'|'theme'|'fix', body, publishedAt }
AnnouncementRead { accountId, announcementId, readAt }
EventOptIn     { accountId, eventId, publicHandle, fieldsPublished[], optedInAt, revokedAt? }
```

Invariants:

- A share token encodes state, never a person (A-04.1).
- Consent records the version of the terms accepted, not just a boolean (A-01.1, A-02).
- A subscription stores the cadence and the charged amount, so a displayed price can always be
  reconciled with what was charged (A-03.1).
- Social publication lists its fields explicitly (A-08).

---

# A-10. Unknowns (this chunk)

| Item                                            | Why unknown                                                                                                                                            | What would settle it                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Whether social sign-in exists in the UI         | Policy lists six providers; the dialog showed none                                                                                                     | A sign-in screen in another state, or a mobile layout         |
| What `Open sharing options` does                | Activating it produced no visible surface in this environment                                                                                          | A browser with a native share sheet, or a signed-in session   |
| Whether results, stats or streaks are shareable | No public evidence                                                                                                                                     | Signed-in observation                                         |
| Whether the tournament recurs                   | One announcement, no follow-up in the archive                                                                                                          | Vendor announcements                                          |
| Checkout flow                                   | Never opened; pricing cards lead to `UPGRADE` but the flow behind it was not entered                                                                   | A signed-in checkout walkthrough                              |
| Tax behaviour at checkout                       | The terms say sales tax is added "as deemed required by us"; whether and how it is computed was not observed                                           | A checkout with a billing address entered                     |
| Renewal mechanics                               | The terms state cancellation takes effect at the end of the current paid term, but the renewal date, dunning and proration behaviour were not observed | A subscription in the account, or vendor docs                 |
| Refund handling in practice                     | The terms state all purchases are non-refundable; whether any exception is honoured in practice is not something the terms can settle                  | Vendor support statements, or the checkout terms as displayed |

Terms content and the three price cadences are no longer unknown: they were read on 29 Nov 2026
and are recorded in A-02.1 and A-03.1.

---

# A-11. Source ledger

Observed live, 29 Nov 2026, logged-out Chrome at 1280x720:

- https://www.wonderspace.app/track — sign-up dialog and its fields, gated-panel toasts, utility bar (bell, bug, feedback, fullscreen, `Remove Ads`, counters), left rail (social links, Discord, share icon), `Open sharing options`
- https://www.wonderspace.app/pricing — three tiers, prices, billing cadence tabs, discount labels, `Get Started Free`
- https://www.wonderspace.app/privacy — data categories, identity providers, operator entity and country, policy date
- https://www.wonderspace.app/terms — read on 29 Nov 2026 through the browser (see A-02.1); the fetch tool's compressed body was not decodable
- https://www.wonderspace.app/creator/request_removal — support and removal email addresses

Vendor-dated posts used in this chunk:

- https://wonderspace.beehiiv.com/p/new-notification-system-themes — 3 Jul 2024 — notification bell, feed contents, read state
- https://wonderspace.beehiiv.com/p/v2529 — 22 Jun 2024 — support email and Discord as bug channels
- https://wonderspace.beehiiv.com/p/new-todo-ui-for-mobile-christmas-backgrounds-v3-0-3 — 18 Dec 2024 — Discord as the feedback venue
- https://wonderspace.beehiiv.com/p/will-you-conquer-the-inaugural-wonderspace-focus-tournament — 5 Jun 2025 — tournament mechanics and the Discord accountability posting with its privacy limit

End of chunk 06.
