# 07.78 Design marketplace: browsing with no connection

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace route. Everything below is our design unless a Sources line says otherwise. The marketplace list is MKT-3500 and install is MKT-5500s; this covers a device with no network.

### MKT-7800 Opening the marketplace offline

- **Parent / sub-features:** child of MKT-3500, children MKT-7800.1 (message), MKT-7800.2 (cached), MKT-7800.3 (limits)
- **What it does:** Says plainly that the marketplace needs a connection, since a list that never loads looks broken.
- **Rules and edge cases:**
  - 1. With no connection the marketplace states that it cannot load and offers to try again.
  - 2. The page does not show an empty list, a spinner that never stops or a partial list.
  - 3. The app never shows a stale list without saying it is stale and when it was fetched.
  - 4. The retry is one action and never repeats on its own.
  - 5. A test asserts the message offline.
  - 6. A test asserts no endless spinner.
  - 7. A test asserts no automatic retry.
- **Data:** none.
- **API and events:** none.
- **UI:** the marketplace list.
- **Repo placement:** marketplace route.
- **Dependencies:** MKT-3500.
- **Acceptance:**
  - [ ] Message offline.
  - [ ] Retry offered.
  - [ ] No endless spinner.
  - [ ] No auto retry.
- **Test plan:** integration (offline), unit (no retry).
- **Sources:** our design.
- **Baseline:** `[ ]` offline behaviour unstated.
- **Arabic and RTL:** The message is translated.

### MKT-7801 A cached list and its age

- **Parent / sub-features:** child of MKT-7800, children MKT-7801.1 (shown), MKT-7801.2 (age), MKT-7801.3 (limits)
- **What it does:** Lets a reader see what the marketplace had last time, without pretending it is current.
- **Rules and edge cases:**
  - 1. The last list the app fetched is shown with the time it was fetched and a line stating it may be out of date.
  - 2. No item on a cached list offers an install action, since the item's current state is unknown.
  - 3. The cached list is kept for seven days and then dropped, and the app shows nothing after that.
  - 4. The app never fetches an item page in the background to freshen the cache.
  - 5. A test asserts the fetch time appears.
  - 6. A test asserts no install action on a cached list.
  - 7. A test asserts the cache is dropped after seven days.
- **Data:** cached list, fetch time.
- **API and events:** none.
- **UI:** the marketplace list.
- **Repo placement:** marketplace route.
- **Dependencies:** MKT-7800.
- **Acceptance:**
  - [ ] Cached list shown.
  - [ ] Fetch time stated.
  - [ ] No install from cache.
  - [ ] Dropped after seven days.
- **Test plan:** unit (cache age), integration (offline).
- **Sources:** our design.
- **Baseline:** `[ ]` no cache.
- **Arabic and RTL:** Times use locale format.

### MKT-7802 Installing with no connection

- **Parent / sub-features:** child of MKT-7800, children MKT-7802.1 (refused), MKT-7802.2 (paid), MKT-7802.3 (limits)
- **What it does:** Keeps an install from being started when it cannot finish.
- **Rules and edge cases:**
  - 1. An install with no connection is refused with one line stating that the item needs a connection to download.
  - 2. A refused install leaves nothing on the device and writes no install record.
  - 3. A paid item is never charged for while offline, and no purchase is started.
  - 4. The app never queues an install to run later when a connection returns.
  - 5. A test asserts the refusal and no record.
  - 6. A test asserts no purchase starts offline.
  - 7. A test asserts no queue exists.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-7800.
- **Acceptance:**
  - [ ] Refused clearly.
  - [ ] Nothing written.
  - [ ] No charge offline.
  - [ ] No queue.
- **Test plan:** integration (offline install), unit (no queue).
- **Sources:** our design.
- **Baseline:** `[ ]` no offline install rule.
- **Arabic and RTL:** The line is translated.

### MKT-7803 An installed item with no connection

- **Parent / sub-features:** child of MKT-7800, children MKT-7803.1 (runs), MKT-7803.2 (list), MKT-7803.3 (limits)
- **What it does:** Keeps the marketplace being offline from affecting what a reader already has.
- **Rules and edge cases:**
  - 1. An installed item runs with no connection, and its settings are readable and editable.
  - 2. The installed list opens offline and shows the items on the device.
  - 3. The list states that update marks are unavailable offline, since the check needs the marketplace.
  - 4. The app never hides an installed item because the marketplace cannot be reached.
  - 5. A test asserts an item runs offline.
  - 6. A test asserts the list opens offline.
  - 7. A test asserts no item is hidden.
- **Data:** install state.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** installed list.
- **Dependencies:** MKT-7800.
- **Acceptance:**
  - [ ] Items run offline.
  - [ ] List opens.
  - [ ] Update marks stated unavailable.
  - [ ] Nothing hidden.
- **Test plan:** integration (offline), unit (list).
- **Sources:** our design.
- **Baseline:** `[ ]` offline install behaviour unstated.
- **Arabic and RTL:** The line is translated.

### MKT-7804 What being offline does not promise

- **Parent / sub-features:** child of MKT-7800, children MKT-7804.1 (no sync), MKT-7804.2 (wording), MKT-7804.3 (limits)
- **What it does:** Keeps the app from promising an offline mode it does not have.
- **Rules and edge cases:**
  - 1. There is no offline mode, no download for later and no saved marketplace.
  - 2. No copy says the marketplace works offline, or that items are available offline beyond what is installed.
  - 3. The app never syncs a reader's marketplace activity when a connection returns, since it records none.
  - 4. The help states that the marketplace needs a connection and installed items do not, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no offline mode setting exists.
  - 7. A test asserts no deferred sync path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-7800.
- **Acceptance:**
  - [ ] No offline mode.
  - [ ] No download for later.
  - [ ] No deferred sync.
  - [ ] Scope stated.
- **Test plan:** copy review, unit (no setting).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
