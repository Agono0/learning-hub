# 14.88 Choosing the form's link slug

**Status:** reachable - `packages/core/src/forms/publish.ts` exists and the import graph reaches it; `packages/core/tests/forms-publish.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the human-readable tail of a form's public link: choosing it, changing it, and what happens to the old one. Public links are FRS-004's family; QR codes are the QR family's (22 in this folder); sites' slugs are 04's family.

Read in the tree before writing:

- FRS-004 issues public links. A chosen slug is a vanity layer over the same link, and its rules are about collisions, changes and the addresses already printed somewhere.

### FSL-001 The owner can choose a slug for the form's link, unique across the workspace, and the random link keeps working

- **Parent / sub-features:** root of 14.88, beside FRS-004. Children FSL-002 (changing the slug), FSL-003 (rules and reservations).
- **What it does:** The owner sets a readable slug on the form; the form answers at the slugged address and at its original random address, both serving the identical form.
- **Rules and edge cases:**
  - 1. The slug is unique per workspace, checked at save with the collision named, because two forms at one address is one form too many at that address.
  - 2. The original random address keeps working forever, per the link-permanence rule, because the slug is a convenience layer and killing the underlying address orphans every link shared before the slug existed.
  - 3. The slug is lowercase letters, digits and hyphens, with a stated length range, normalized at save, because case-sensitive URLs are a trap and punctuation in a slug is a support ticket.
  - 4. A form's slug never affects its data, keys or responses, per the address-is-not-identity discipline, because renaming an address must never be a data operation.
  - 5. A test sets a slug, asserts both addresses serve, and asserts the collision refusal.
- **Data:** `forms.slug` (`new` column, unique per workspace, migration placeholder 071).
- **API and events:** the form settings write path. Event `form.slug_set`.
- **UI:** the slug field on the publish settings with the full preview.
- **Repo placement:** core `packages/core/src/forms/publish.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-004.
- **Acceptance:**
  - [ ] Unique per workspace, collision named.
  - [ ] Random address immortal.
  - [ ] Normalized charset.
- **Test plan:** a both-addresses test; a collision test.
- **Sources:** our design.
- **Baseline:** `[ ]` no chosen slugs exist; links are random only.
- **Arabic and RTL:** The slug stays latin; the settings copy is translated.

### FSL-002 Changing the slug redirects the old one for a stated window, then frees it, and the change is stated where links are managed

- **Parent / sub-features:** FSL-001. Children FSL-002.1 (the redirect window), FSL-002.2 (the reuse rule).
- **What it does:** The owner can change the slug; the old slug redirects to the new one for a stated window (weeks), then is released for reuse.
- **Rules and edge cases:**
  - 1. The redirect window is stated at the change with its end date, because a redirect that silently expires is a broken link with a delayed fuse.
  - 2. During the window the old slug is reserved to this form: nobody else can claim it, because a redirect that turns into someone else's form is a hijack with a waiting period.
  - 3. After the window the slug is free and the old address answers the ordinary not-found state, per the public-surface discipline, because promises need end dates and this one ends plainly.
  - 4. The publish settings list every past slug with its window end, because the owner who printed last quarter's flyer deserves to know exactly when it dies.
  - 5. A test changes the slug, asserts the redirect, the reservation, and the release after the window.
- **Data:** `form_slug_history` (`new` table: form, slug, valid_until; migration placeholder 071).
- **API and events:** the settings write path. Event `form.slug_changed`.
- **UI:** the past-slugs list with end dates.
- **Repo placement:** core `packages/core/src/forms/publish.ts` (`new`), tests (`new`).
- **Dependencies:** FSL-001, FRS-004.
- **Acceptance:**
  - [ ] Redirect with a stated end.
  - [ ] Reserved during the window.
  - [ ] History listed.
- **Test plan:** a change-and-expire test.
- **Sources:** our design.
- **Baseline:** `[ ]` no slug changes exist (no slugs exist).
- **Arabic and RTL:** The list is translated.

### FSL-003 Reserved words are refused, QR codes follow the current address, and the slug never leaks into places it does not belong

- **Parent / sub-features:** FSL-001. Children FSL-003.1 (reservations), FSL-003.2 (downstream surfaces).
- **What it does:** A stated reserved-word list (app paths, legal pages, support) refuses matching slugs; QR codes and embed snippets always render the address in force at generation time.
- **Rules and edge cases:**
  - 1. The reserved list covers the product's own routes and a stated set of sensitive words, refused at save with the reason, because a form at /admin is a phishing kit we shipped.
  - 2. QR codes (22's family) generate from the address in force at that moment and are never retroactively re-pointed, per the QR family's rules, because a printed code is paper and paper does not update.
  - 3. Embed snippets carry the address in force at copy time with the slug-change rule stated beside them, per EMB-001's family.
  - 4. The slug never appears inside the form's data, exports or automation payloads as anything but the address, per the address-is-not-identity discipline.
  - 5. A test claims a reserved word and asserts the refusal; a test changes a slug and asserts the QR and embed behavior.
- **Data:** the reserved list in code; history rows cover the rest.
- **API and events:** the settings write path.
- **UI:** the refusal message, the QR and embed contexts.
- **Repo placement:** core `packages/core/src/forms/publish.ts` (`new`), tests (`new`).
- **Dependencies:** FSL-001, EMB-001.
- **Acceptance:**
  - [ ] Reserved words refused.
  - [ ] QR and embeds use the address in force.
  - [ ] No slug in data.
- **Test plan:** a reservation test; a downstream test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reservations exist (no slugs exist).
- **Arabic and RTL:** The refusal message is translated.
