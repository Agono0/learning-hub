# 09.54 Embedded content in shared pages

Repo facts checked at commit 37105ab against `apps/web/public/sw.js` (cache and fetch handling), `packages/core/src/online/index.ts` (`filterContentSafety`, blocked words list), COL-222 (what an external reader can never see), COL-052 (web clipper), COL-113 (preview and text extraction). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A page can show a video, a map or a document from another site. An embed loads a third party inside a shared page, so it affects privacy, offline use and safety. These entries state the rules.

### COL-570 Which embeds are allowed

- **Parent / sub-features:** parent COL-052, children COL-570.1 to COL-570.3
- **What it does:** Limits embeds to a reviewed list of providers.
- **Rules and edge cases:**
  1. Only addresses on a provider allow list embed; any other address stays a plain link.
  2. The list is set by the product and an owner can turn individual providers off for the workspace.
  3. Only https addresses embed.
  4. An embed address passes the same content safety filter as page text.
  5. A page can hold at most 10 embeds (proposal).
  6. A test asserts the plain-link fallback and the https rule.
- **Data:** provider list in configuration; no new table.
- **API and events:** `POST /api/pages/:id/embeds`; event `embed.added`.
- **UI:** an embed command and a provider toggle list in workspace settings.
- **Repo placement:** `packages/core/src/embeds/allow-list.ts` (new).
- **Dependencies:** COL-052, COL-113.
- **Acceptance:**
  - [ ] Unlisted addresses stay links.
  - [ ] Only https embeds.
  - [ ] Owners can disable providers.
  - [ ] The 10 cap holds.
- **Test plan:** unit tests per rule; a filter test.
- **Sources:** none external; the 10 cap is our proposal.
- **Baseline:** [~] A content safety filter exists in `online/index.ts`; no embed path exists.
- **Arabic and RTL:** The embed frame follows the page direction; its inner content does not.

### COL-571 What an embed tells the provider

- **Parent / sub-features:** parent COL-570, children COL-571.1 to COL-571.2
- **What it does:** States the privacy cost of loading an embed.
- **Rules and edge cases:**
  1. An embed loads only after the reader taps it, never on page open.
  2. Before the first tap per provider the reader sees which provider will be contacted.
  3. The page sends no member name, email or workspace id to the provider.
  4. An owner can set a workspace to links only, which shows no embeds at all.
  5. External readers see click-to-load embeds only when the link allows it (COL-222).
  6. A test asserts no load before the tap and no identity sent.
- **Data:** none.
- **API and events:** none.
- **UI:** a placeholder card naming the provider.
- **Repo placement:** `packages/core/src/embeds/consent.ts` (new).
- **Dependencies:** COL-570, COL-222.
- **Acceptance:**
  - [ ] No load before the tap.
  - [ ] The provider is named first.
  - [ ] No identity is sent.
  - [ ] Links-only mode works.
- **Test plan:** unit tests per rule; a network capture test.
- **Sources:** none external.
- **Baseline:** [ ] No embed consent exists.
- **Arabic and RTL:** The placeholder text is Arabic-ready.

### COL-572 Embeds offline

- **Parent / sub-features:** parent COL-570, children COL-572.1 to COL-572.2
- **What it does:** States how an embed looks without a connection.
- **Rules and edge cases:**
  1. Offline, an embed shows its placeholder with the title and address, never an error frame.
  2. The product does not cache third-party embed content.
  3. A page's text and layout do not shift when an embed fails to load.
  4. Coming online does not auto-load embeds; the tap rule still applies.
  5. Export writes the address and title, not the embed content (COL-051).
  6. A test asserts the offline placeholder and the stable layout.
- **Data:** none.
- **API and events:** none.
- **UI:** a placeholder with fixed height.
- **Repo placement:** `packages/core/src/embeds/offline.ts` (new).
- **Dependencies:** COL-570, COL-051.
- **Acceptance:**
  - [ ] Offline shows a placeholder.
  - [ ] Third-party content is never cached.
  - [ ] Layout is stable.
  - [ ] Export holds address and title.
- **Test plan:** unit tests per rule; a layout test.
- **Sources:** none external.
- **Baseline:** [ ] No embed offline rule exists.
- **Arabic and RTL:** The placeholder is Arabic-ready.

### COL-573 An embed that disappears

- **Parent / sub-features:** parent COL-570, children COL-573.1 to COL-573.2
- **What it does:** States how a dead or removed embed is shown.
- **Rules and edge cases:**
  1. A target that returns an error shows the placeholder with an unavailable note after the reader taps.
  2. The address and the title stay in the page.
  3. A provider removed from the allow list turns existing embeds into plain links.
  4. The change is not recorded as a page edit.
  5. Owners see a list of pages with embeds from a removed provider.
  6. A test asserts the downgrade to links and the owner list.
- **Data:** none.
- **API and events:** none.
- **UI:** an unavailable note.
- **Repo placement:** `packages/core/src/embeds/removal.ts` (new).
- **Dependencies:** COL-570.
- **Acceptance:**
  - [ ] Dead targets show a note.
  - [ ] Removed providers become links.
  - [ ] No page version is created.
  - [ ] Owners get the page list.
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] No embed removal rule exists.
- **Arabic and RTL:** The note is Arabic-ready.

### COL-574 Embeds and accessibility

- **Parent / sub-features:** parent COL-570, children COL-574.1 to COL-574.2
- **What it does:** States how embeds are reachable without a pointer.
- **Rules and edge cases:**
  1. Each embed has a title the member sets or the provider supplies, used as its accessible name.
  2. The placeholder is reachable by keyboard and activates with Enter or Space.
  3. Focus does not get trapped inside the frame; Escape returns focus to the placeholder.
  4. A video embed shows a text link to its address for readers who cannot use the frame.
  5. Reduced motion stops autoplay for all embeds.
  6. A test asserts the keyboard path and the focus return.
- **Data:** none.
- **API and events:** none.
- **UI:** a labeled placeholder and a text link.
- **Repo placement:** `packages/core/src/embeds/a11y.ts` (new).
- **Dependencies:** COL-570, COL-017.
- **Acceptance:**
  - [ ] Embeds have accessible names.
  - [ ] Keyboard activation works.
  - [ ] Focus is never trapped.
  - [ ] Reduced motion stops autoplay.
- **Test plan:** keyboard tests; a reduced-motion test.
- **Sources:** none external.
- **Baseline:** [ ] No embed accessibility rule exists.
- **Arabic and RTL:** The accessible name keeps its own direction.

### COL-575 Embeds and the assistant

- **Parent / sub-features:** parent COL-570, children COL-575.1 to COL-575.2
- **What it does:** States whether the assistant reads embedded content.
- **Rules and edge cases:**
  1. The assistant sees an embed's title and address only, never its content.
  2. It does not fetch the address on its own.
  3. A member can paste text from the embed into the page, which then counts as page text.
  4. Search indexes the title and address only (COL-120).
  5. Citations to an embed point to the address.
  6. A test asserts no fetch and the title-only index.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/ai/embed-context.ts` (new).
- **Dependencies:** COL-570, COL-100, COL-120.
- **Acceptance:**
  - [ ] Only title and address reach the assistant.
  - [ ] No automatic fetch.
  - [ ] Search holds title and address only.
  - [ ] Citations use the address.
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] No embed context rule exists.
- **Arabic and RTL:** Titles keep their own direction.
