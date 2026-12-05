# 15.80 Where replies to billing mail go

**Status:** reachable - `packages/core/src/billing/replies.ts` exists and the import graph reaches it; `packages/core/tests/billing-replies.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the other direction of billing mail: what happens when the customer hits reply. The mail discipline is MLG-001's family; the billing contact is BCT-003's family; support's discipline is SUP-001's family.

Read in the tree before writing:

- Every billing mail we send (invoices, reminders, notices) invites a reply by existing; an invoice mail from a no-reply address is a door slammed on a money question. The reply path must be stated, staffed or honestly absent.

### RPL-001 Every billing mail carries a working reply address that reaches a stated queue, never a no-reply

- **Parent / sub-features:** root of 15.80. Children RPL-002 (what the queue does), RPL-003 (the reply's context).
- **What it does:** Invoice, reminder and notice mails carry a reply address that lands in a stated support queue; the address and its expected use are named in the mail's footer.
- **Rules and edge cases:**
  - 1. No billing mail ever comes from a no-reply address, because money mail is the mail people reply to, and a bounced answer to a charge question reads as deliberate evasion.
  - 2. The reply address is one stated mailbox for billing, named in the footer with a one-line expectation ("a person reads this"), because an address that might be a bot, a void or a ticketing maze is three different products pretending to be one.
  - 3. The address is per-sender-domain stable, not per-mail generated, because a customer who saved the address should find it still works next quarter (`proposal`).
  - 4. The queue's existence is operational, stated in the runbook: an unread billing queue is worse than an honest no-reply, and the runbook names its owner and its cadence.
  - 5. A test inspects each billing mail kind and asserts the reply address and footer line.
- **Data:** configuration for the reply address; no new tables.
- **API and events:** the mail send path (MLG-001's family).
- **UI:** the mail footers.
- **Repo placement:** the billing mail templates (`new`), configuration, tests (`new`).
- **Dependencies:** BCT-003, MLG-001's family.
- **Acceptance:**
  - [ ] Never no-reply.
  - [ ] One stated mailbox with an expectation line.
  - [ ] Runbook-owned queue.
- **Test plan:** a template test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reply-path rules exist.
- **Arabic and RTL:** The footer line is translated per the mail's language.

### RPL-002 A reply is answered by a person against the workspace's billing facts, within a stated window, and the thread stays on the record

- **Parent / sub-features:** RPL-001. Children RPL-002.1 (the handling), RPL-002.2 (the record).
- **What it does:** Replies land in the queue with the workspace identified; a team member answers within a stated window; the thread attaches to the workspace's billing record.
- **Rules and edge cases:**
  - 1. The reply is matched to its workspace by the mail's stated identifiers, and an unmatched reply is still answered, never dropped, because a customer writing from a new address about their invoice is common and dropping it is the worst triage outcome.
  - 2. The answering person sees billing state, never content, per SUP-001's discipline: invoice states, dates and amounts, not card numbers or workspace content.
  - 3. The stated response window lives in the mail footer's expectation line and the runbook agrees, because a promise in the footer that operations never heard of is a lie on letterhead.
  - 4. The thread is attached to the workspace's billing record with actor and time, per the audit discipline (PRM-040), because "what did we tell them about the March invoice" is a question with a right answer.
  - 5. A test replies and asserts the match, the queue entry and the record attachment.
  - 6. A test replies from an unknown address and asserts a human-handled unmatched path.
- **Data:** the billing thread rows (`new` table, migration placeholder).
- **API and events:** the mail receive path. Event `billing.reply_received`.
- **UI:** the team's queue and the workspace's billing record view.
- **Repo placement:** core `packages/core/src/billing/replies.ts` (`new`), tests (`new`).
- **Dependencies:** RPL-001, SUP-001, PRM-040.
- **Acceptance:**
  - [ ] Matched or human-handled, never dropped.
  - [ ] State, never content, for the answerer.
  - [ ] Threads on the record.
- **Test plan:** a match test; an unmatched test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reply handling exists.
- **Arabic and RTL:** The queue view mirrors; replies keep their own language and script.

### RPL-003 An automated reply state machine never pretends to be a person, and every automatic word says what it is

- **Parent / sub-features:** RPL-001. Children RPL-003.1 (the auto-acknowledgement), RPL-003.2 (the honesty rule).
- **What it does:** An optional immediate acknowledgement tells the sender their reply arrived and names the window; it is plainly marked automatic, and no other automatic reply exists.
- **Rules and edge cases:**
  - 1. The acknowledgement states it is automatic in its first line, because a robot writing warmly without saying so is the small deception that teaches customers to distrust every later human word.
  - 2. It sends once per thread, never per message, per the once-plainly discipline, because an ack bot answering every paragraph is a mail loop with manners.
  - 3. No automatic message ever answers a billing question: amounts, states and decisions come from a person, because a template answering "was I charged twice" will eventually answer wrong, with money attached.
  - 4. The acknowledgement names the same window RPL-002 promises, from the same configuration, because two stated windows that disagree is a broken promise found by reading our own mail.
  - 5. A test asserts one ack per thread, its automatic marking and the matching window.
- **Data:** the thread rows (RPL-002).
- **API and events:** the mail send path. Event `billing.reply_acknowledged`.
- **UI:** the acknowledgement mail.
- **Repo placement:** core `packages/core/src/billing/replies.ts` (`new`), tests (`new`).
- **Dependencies:** RPL-001, RPL-002.
- **Acceptance:**
  - [ ] Marked automatic, once per thread.
  - [ ] No automatic answers to money questions.
  - [ ] One window, one source.
- **Test plan:** an ack test.
- **Sources:** our design.
- **Baseline:** `[ ]` no acknowledgement rules exist.
- **Arabic and RTL:** The acknowledgement is translated per the thread's language.
