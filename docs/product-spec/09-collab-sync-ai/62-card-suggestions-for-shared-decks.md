# 09.62 Card suggestions for shared decks

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (noteBullets with `cardId`), COL-037 (suggesting mode on pages) and COL-163. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A reader proposes a new card or a fix; an editor accepts or declines. COL-590 flags a problem; this proposes the answer.

### COL-650 Proposing a card

- **Parent / sub-features:** parent COL-163, children COL-650.1 to COL-650.2
- **What it does:** A reader submits a new card for a deck.
- **Rules and edge cases:**
  1. A proposal holds front text, back text and an optional note of at most 500 characters (proposal).
  2. Front and back are each at most 2,000 characters (proposal).
  3. Any member with read access can propose; guests cannot.
  4. A member has at most 10 open proposals per deck (proposal).
  5. A proposal never appears in study until accepted.
  6. A test asserts the length and open-count caps.
- **Data:** proposal rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/decks/:id/proposals`; event `proposal.created`.
- **UI:** a propose action on the deck.
- **Repo placement:** `packages/core/src/decks/proposal.ts` (new).
- **Dependencies:** COL-163, COL-037
- **Acceptance:**
  - [ ] Caps hold.
  - [ ] Guests cannot propose.
  - [ ] Proposals stay out of study.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No card proposal exists; COL-037 covers page text only.
- **Arabic and RTL:** Front and back keep their own direction.

### COL-651 Proposing a fix to a card

- **Parent / sub-features:** parent COL-650, children COL-651.1 to COL-651.2
- **What it does:** A reader proposes new text for an existing card.
- **Rules and edge cases:**
  1. A fix names the card id and the new front or back text.
  2. It shows a diff against the current text.
  3. A card with an open fix accepts more fixes; editors see them as a list.
  4. A fix on a deleted card closes as card removed.
  5. A fix links to an open flag if the proposer has one (COL-590).
  6. A test asserts the diff and the flag link.
- **Data:** a `card_id` on proposal rows.
- **API and events:** same path with a card id.
- **UI:** a suggest fix action on a card.
- **Repo placement:** `packages/core/src/decks/proposal-fix.ts` (new).
- **Dependencies:** COL-650, COL-590
- **Acceptance:**
  - [ ] A diff is shown.
  - [ ] Several fixes can coexist.
  - [ ] Flags link.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No fix proposal exists.
- **Arabic and RTL:** The diff reads in the text direction.

### COL-652 Accepting or declining

- **Parent / sub-features:** parent COL-650, children COL-652.1 to COL-652.2
- **What it does:** An editor decides on a proposal.
- **Rules and edge cases:**
  1. Editors and owners can accept, edit then accept, or decline.
  2. Accepting creates a card edit row crediting the proposer (HIS-500).
  3. Declining can carry a note of at most 300 characters (proposal).
  4. Accepting one fix to a card marks other open fixes to the same text as outdated.
  5. A decision cannot be undone, but the card can be edited.
  6. A test asserts the credit and the outdated mark.
- **Data:** none.
- **API and events:** `POST /api/proposals/:id/decide`; events `proposal.accepted`, `proposal.declined`.
- **UI:** accept, edit and decline buttons.
- **Repo placement:** `packages/core/src/decks/proposal-decide.ts` (new).
- **Dependencies:** COL-650, HIS-500
- **Acceptance:**
  - [ ] Three outcomes exist.
  - [ ] The proposer is credited.
  - [ ] Competing fixes go outdated.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No decision flow exists.
- **Arabic and RTL:** None.

### COL-653 Proposer privacy and credit

- **Parent / sub-features:** parent COL-650, children COL-653.1 to COL-653.2
- **What it does:** States how the proposer is shown.
- **Rules and edge cases:**
  1. Credit shows the proposer name on the edit row for editors.
  2. A proposer can choose no public credit; editors still see the name.
  3. Readers see the card, not who proposed it.
  4. A proposer who left shows as a name in text (HIS-431).
  5. Credit never changes deck ownership.
  6. A test asserts the no-credit choice.
- **Data:** a `credit` flag.
- **API and events:** none.
- **UI:** a credit toggle on the proposal.
- **Repo placement:** `packages/core/src/decks/proposal-credit.ts` (new).
- **Dependencies:** COL-650, HIS-431
- **Acceptance:**
  - [ ] Credit is optional.
  - [ ] Editors always see names.
  - [ ] Ownership is unchanged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No credit rule exists.
- **Arabic and RTL:** None.

### COL-654 Notifications for proposals

- **Parent / sub-features:** parent COL-650, children COL-654.1 to COL-654.2
- **What it does:** States who is told.
- **Rules and edge cases:**
  1. Editors get proposals in the digest (COL-097).
  2. The proposer gets one notice on decision.
  3. Mute and focus hold notices (COL-099, COL-621).
  4. A decline note is shown to the proposer only.
  5. A proposal never counts as a mention.
  6. A test asserts the single decision notice.
- **Data:** none.
- **API and events:** notification path.
- **UI:** none.
- **Repo placement:** `packages/core/src/decks/proposal-notify.ts` (new).
- **Dependencies:** COL-650, COL-097
- **Acceptance:**
  - [ ] Editors get a digest.
  - [ ] One decision notice.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No class exists.
- **Arabic and RTL:** The notice is Arabic-ready.

### COL-655 Limits and expiry

- **Parent / sub-features:** parent COL-650, children COL-655.1 to COL-655.2
- **What it does:** States abuse limits and aging.
- **Rules and edge cases:**
  1. An open proposal expires after 60 days and closes as expired (proposal).
  2. A proposer can withdraw at any time.
  3. A member can send at most 30 proposals per day per workspace (proposal).
  4. Editors can mute a proposer for 30 days, silently.
  5. Mutes appear in the settings record (HIS-220).
  6. A test asserts the expiry and daily cap.
- **Data:** none.
- **API and events:** none.
- **UI:** a withdraw action and a mute action.
- **Repo placement:** `packages/core/src/decks/proposal-limits.ts` (new).
- **Dependencies:** COL-650, HIS-220
- **Acceptance:**
  - [ ] Expiry is 60 days.
  - [ ] Daily cap holds.
  - [ ] Mutes are silent and recorded.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No limits exist.
- **Arabic and RTL:** Times use Western digits.
