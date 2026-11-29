# 07.85 Design marketplace: an item that needs an account

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page. Everything below is our design unless a Sources line says otherwise. Paid items are MKT-3600s and install is MKT-5500s; this covers an item that cannot work signed out.

### MKT-8500 An item that needs an account

- **Parent / sub-features:** child of MKT-5500, children MKT-8500.1 (stated), MKT-8500.2 (install), MKT-8500.3 (limits)
- **What it does:** States before an install that the item needs an account, since finding out after is a broken item.
- **Rules and edge cases:**
  - 1. An item may declare that it needs an account, and its page states that in one line.
  - 2. The install action is offered, and it states that installing needs a sign in.
  - 3. Signing in returns the reader to the same item page (MKT-7100).
  - 4. The app never installs such an item and leaves it failing later.
  - 5. A test asserts the line on the page.
  - 6. A test asserts the install line.
  - 7. A test asserts no install while signed out.
- **Data:** item needs, account state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page, install path.
- **Dependencies:** MKT-5500
- **Acceptance:**
  - [ ] Need stated.
  - [ ] Install says sign in.
  - [ ] Return to the page.
  - [ ] Never installed while signed out.
- **Test plan:** unit (state), integration (signed out).
- **Sources:** our design.
- **Baseline:** `[ ]` no account requirement field.
- **Arabic and RTL:** The lines are translated.

### MKT-8501 An item already installed when the account goes

- **Parent / sub-features:** child of MKT-8500, children MKT-8501.1 (runs), MKT-8501.2 (line), MKT-8501.3 (limits)
- **What it does:** Keeps an item honest about an account it no longer has.
- **Rules and edge cases:**
  - 1. An installed item that needs an account states that it needs a sign in when the account is signed out.
  - 2. The item does not run while signed out, and it says why in one line.
  - 3. The item's settings are kept, and they are there after signing in again.
  - 4. The app never runs the item signed out and never falls back to a reduced version.
  - 5. A test asserts the line.
  - 6. A test asserts the item does not run.
  - 7. A test asserts settings survive a sign in.
- **Data:** account state, settings.
- **API and events:** none.
- **UI:** the installed list and item page.
- **Repo placement:** install path, item page.
- **Dependencies:** MKT-8500
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Does not run.
  - [ ] Settings kept.
  - [ ] No reduced version.
- **Test plan:** integration (sign out), unit (settings).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a lost account.
- **Arabic and RTL:** The line is translated.

### MKT-8502 What such an item keeps on the device

- **Parent / sub-features:** child of MKT-8500, children MKT-8502.1 (files), MKT-8502.2 (no content), MKT-8502.3 (limits)
- **What it does:** Keeps the item's files on the device while making clear that nothing personal is stored.
- **Rules and edge cases:**
  - 1. The item's files stay on the device while signed out, so signing in again does not download them twice.
  - 2. The app never keeps account content on the device for such an item, and the page states that.
  - 3. Removing the item removes its files, whether or not the reader is signed in.
  - 4. The app never deletes an item's files because an account signed out.
  - 5. A test asserts the files stay.
  - 6. A test asserts removal works signed out.
  - 7. A test asserts no content is kept.
- **Data:** item files.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-8500
- **Acceptance:**
  - [ ] Files stay.
  - [ ] No content kept.
  - [ ] Removal works.
  - [ ] Nothing deleted on sign out.
- **Test plan:** integration (sign out), unit (removal).
- **Sources:** our design.
- **Baseline:** `[ ]` scope unstated.
- **Arabic and RTL:** Not applicable.

### MKT-8503 An item that needs an account and a newer app

- **Parent / sub-features:** child of MKT-8500, children MKT-8503.1 (both), MKT-8503.2 (order), MKT-8503.3 (limits)
- **What it does:** States both reasons at once rather than one at a time, since a reader should not fix one to find another.
- **Rules and edge cases:**
  - 1. Where an item needs both a newer app and an account, the page states both in one line.
  - 2. The install action stays unavailable until both are met.
  - 3. The app never states one reason and hides the other until it is fixed.
  - 4. The two reasons are never merged into one vague line.
  - 5. A test asserts both appear.
  - 6. A test asserts install stays unavailable.
  - 7. A test asserts no second surprise reason.
- **Data:** item needs, app version, account.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-8500, MKT-6800
- **Acceptance:**
  - [ ] Both reasons at once.
  - [ ] Install unavailable.
  - [ ] Nothing hidden.
  - [ ] No vague line.
- **Test plan:** unit (both), integration (page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for both.
- **Arabic and RTL:** The line is translated.

### MKT-8504 What an account requirement does not promise

- **Parent / sub-features:** child of MKT-8500, children MKT-8504.1 (no sync), MKT-8504.2 (wording), MKT-8504.3 (limits)
- **What it does:** Keeps an account from being sold as a way to carry an item between devices.
- **Rules and edge cases:**
  - 1. An account requirement never means the item is synced between devices and never means its settings follow the reader.
  - 2. The app never reads an item's settings from an account for such an item, beyond what the item needs to run.
  - 3. No copy says an item is tied to an account or that it needs the account to be useful.
  - 4. The help states which items need an account, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no settings sync path exists.
  - 7. A test asserts no tied wording exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-8500
- **Acceptance:**
  - [ ] No sync.
  - [ ] No settings follow.
  - [ ] No tied wording.
  - [ ] Which items stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
