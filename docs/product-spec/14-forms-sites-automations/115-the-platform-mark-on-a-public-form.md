# 14.115 The platform mark on a public form

Header: repo read at branch head `59cfc9e5` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns our own name on someone else's form: whether a "made with" mark appears on a published form or site, and who may turn it off. The form's own branding is `89-a-forms-own-branding.md` (FBR-001's family); the plan gate is `../15-plans-admin-export/02-entitlements-and-plan-limits.md` (ENT-001's family); the published page chrome is `04-public-sites-and-wikis.md` (SIT-001's family).

Read in the tree before writing:

- `89-a-forms-own-branding.md` (FBR-001's family) for the owner's branding layer

### PMK-001 A small platform mark shows on free-plan public forms, a paid plan turns it off, and the setting never pretends otherwise

- **Parent / sub-features:** FBR-001's family. Children PMK-001.1 (the mark), PMK-001.2 (the switch).
- **What it does:** Published forms and sites on the free plan carry one small "made with" mark in the footer; a paid plan gains the switch to remove it, and the branding settings show the state honestly on every plan.
- **Rules and edge cases:**
  - 1. The mark is one line of text with our name and a link, never a logo banner, never animated, never injected mid-form, because a host's mark should read as a credit, not a billboard.
  - 2. On the free plan the settings show the mark as on, with the paid plan named as the way to remove it, per ENT-003's refusal discipline: the screen tells the truth and names the door, and never shows a disabled toggle that teases.
  - 3. Removing the mark is a per-workspace setting that applies to every published form and site at once, because per-form switches turn a plan feature into forty chores.
  - 4. The mark never appears in exports, in emails to respondents, on the confirmation receipt (28's family), or in the QR code's payload (22's family), because the credit belongs on the page, not in the respondent's artifacts.
  - 5. The printed blank form (39's family) carries no mark, because paper has no links and a credit line on a classroom handout is advertising to the wrong audience.
  - 6. The mark follows the page's language and direction like any footer text, and the link goes to our home page with the same referrer discipline as SIT-006's family.
  - 7. A test asserts the mark renders on a free-plan form, is absent on a paid-plan form with the switch off, and appears in no export or email.
- **Data:** a `hide_platform_mark` boolean on the workspace's settings, gated by the plan check (`new` key; no migration).
- **API and events:** the publish render reads the plan and the key; no events.
- **UI:** the footer mark; the settings line or switch per plan.
- **Repo placement:** the footer partial with the published-page chrome (`apps/web`, `new` line); the gate check beside ENT-003's resolver (`new` call).
- **Dependencies:** FBR-001's family; ENT-001, ENT-003; SIT-001's, SIT-006's families; 28's, 22's, 39's families.
- **Acceptance:**
  - [ ] One small credit line on free; the paid switch removes it everywhere at once.
  - [ ] No mark in exports, emails, receipts, QR payloads or print.
- **Test plan:** the plan-gate render test; an export-and-email absence test.
- **Sources:** our design; a removable credit line is ordinary hosted-tool practice.
- **Baseline:** [ ] verify no mark exists in the publish render today, so the free-plan default is a deliberate addition, not a discovery.
- **Arabic and RTL:** the credit line localizes and mirrors; our name stays Latin.

### PMK-002 The mark never claims endorsement and the owner's branding never imitates ours

- **Parent / sub-features:** PMK-001.
- **What it does:** The credit's wording is attribution only, and the owner's own branding (FBR-001's family) may not use our name or logo, because a form that looks operated by us is a trust problem with a stylesheet.
- **Rules and edge cases:**
  - 1. The wording is "made with" or its localized equivalent, never "powered by" paired with the owner's name in a way that implies we operate the form, because respondents should never think their answers go to us.
  - 2. The owner's branding upload refuses our name and logo marks, with the refusal stated, per the same honesty rule as the phishing-surface reasoning in FBR-004's family.
  - 3. The privacy line on the form (03's family) already names the owner as the data's recipient; the mark must never contradict it, and a render test asserts both coexist unchanged.
- **Data:** none.
- **API and events:** none.
- **UI:** the wording; the upload refusal.
- **Repo placement:** the refusal with the branding upload validation (`new` check).
- **Dependencies:** PMK-001; FBR-001's, FBR-004's families; 03's family.
- **Acceptance:**
  - [ ] Attribution wording only; owner branding cannot imitate us; the privacy line stands.
- **Test plan:** the refusal test; the coexistence render test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the attribution verb localizes with the same care as the privacy line.
