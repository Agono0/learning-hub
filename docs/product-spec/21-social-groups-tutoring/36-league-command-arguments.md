# 21.36 League command arguments

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/leagues/mutation-args.ts` (158 lines; header, `flagValues`, `parsePromptSpec` and the first cases of `parseMutationArgs` read): the file is inactive groundwork shared by the CLI so the argument grammar is tested once in core; every result is run through `LeagueMutationSchema` so a typo can never queue a mutation the authority would reject as malformed; grammar for join with an alias and one optional invite, rename, leave, invite-create with a digest and optional uses and hours, invite-revoke, invite-policy on or off, remove-member, unblock-member, transfer-founder, duel-open with a duel id, an opponent signer id and one or more prompts, duel-start, duel-answer and close-round; a prompt spec is id::question::answers separated by a pipe; invite-create defaults to 1 use and 24 hours and converts hours to milliseconds; non-numbers are refused. Parsing is local and sends nothing.

### SOC-2473 One grammar parsed in core

- **Parent / sub-features:** SOC-2401 area 21.
- **What it does:** League commands are parsed once in core so every surface uses the same grammar.
- **Rules and edge cases:**
  - 1. 1. The CLI file only prints results.
  - 2. 2. `parseMutationArgs` returns ok with a mutation or an error text.
  - 3. 3. Every result is checked by `LeagueMutationSchema`.
  - 4. 4. A typo can never queue a mutation the authority would refuse as malformed.
  - 5. 5. A missing type gives the error mutation type required.
  - 6. 6. Parsing sends nothing and changes nothing.
  - 7. 7. The file is inactive groundwork, so the CLI path is `[unverified]` as a live feature.
  - 8. 8. A test passes an empty list and asserts the error and no mutation.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/mutation-args.ts:68`.
- **Dependencies:** SOC-2401.
- **Acceptance:**
  - [ ] Every result passes the schema.
  - [ ] Parsing has no side effect.
- **Test plan:** an empty test; a schema test; a no-effect test.
- **Sources:** `packages/core/src/leagues/mutation-args.ts:1` to `:9` and `:68` to `:72`.
- **Baseline:** `[~]` exists as groundwork.
- **Arabic and RTL:** Not applicable.

### SOC-2474 Join and rename

- **Parent / sub-features:** SOC-2473.
- **What it does:** Join and rename take an alias and join may take one invite.
- **Rules and edge cases:**
  - 1. 1. `join <alias> [--invite code]` needs a non-empty alias.
  - 2. 2. An alias may have spaces and is joined from the remaining words.
  - 3. 3. More than one invite flag is refused.
  - 4. 4. `rename <alias>` needs a non-empty alias.
  - 5. 5. An empty alias gives a plain error naming the command.
  - 6. 6. The alias is a display name, never a real name by default.
  - 7. 7. The alias passes the schema limits.
  - 8. 8. A test asserts join with two invites fails and join with Sam Lee gives alias Sam Lee.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/mutation-args.ts:76` to `:90`.
- **Dependencies:** SOC-2473.
- **Acceptance:**
  - [ ] Alias rules are exact.
  - [ ] Two invites are refused.
- **Test plan:** a join test; a two-invite test; a rename test.
- **Sources:** `packages/core/src/leagues/mutation-args.ts:76` to `:90`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Arabic aliases pass through unchanged.

### SOC-2475 Leave takes no arguments

- **Parent / sub-features:** SOC-2473.
- **What it does:** Leave is a command with nothing after it.
- **Rules and edge cases:**
  - 1. 1. `leave` with any extra argument is refused.
  - 2. 2. The error says leave takes no arguments.
  - 3. 3. A leave is queued only after the learner confirms in the UI, `proposal`.
  - 4. 4. Leaving never deletes the learner's own practice data.
  - 5. 5. Leaving a league the learner is not in is refused by the authority.
  - 6. 6. A leave is shown in the learner's own history.
  - 7. 7. No one else is told why.
  - 8. 8. A test asserts leave x fails and leave passes.
- **Data:** none.
- **API and events:** none.
- **UI:** a leave button with a confirm step.
- **Repo placement:** `packages/core/src/leagues/mutation-args.ts:91`.
- **Dependencies:** SOC-2473.
- **Acceptance:**
  - [ ] Extras are refused.
  - [ ] Practice data stays.
- **Test plan:** an extra-arg test; a plain test; a data-kept test.
- **Sources:** `packages/core/src/leagues/mutation-args.ts:91` to `:94`.
- **Baseline:** `[x]` the parser exists, the confirm step `[ ]`.
- **Arabic and RTL:** The button mirrors.

### SOC-2476 Invite options and defaults

- **Parent / sub-features:** SOC-2473.
- **What it does:** An invite has one digest, a use count and a lifetime with safe defaults.
- **Rules and edge cases:**
  - 1. 1. `invite-create <digest>` needs exactly one digest.
  - 2. 2. Uses default to 1.
  - 3. 3. Hours default to 24.
  - 4. 4. Hours convert to milliseconds and are rounded.
  - 5. 5. A value that is not a number is refused.
  - 6. 6. The schema sets the upper limits.
  - 7. 7. `invite-revoke` needs exactly one digest.
  - 8. 8. A test asserts defaults of 1 use and 86400000 ms, and --hours 0.5 gives 1800000.
- **Data:** none.
- **API and events:** none.
- **UI:** an invite form.
- **Repo placement:** `packages/core/src/leagues/mutation-args.ts:95` to `:112`.
- **Dependencies:** SOC-2473.
- **Acceptance:**
  - [ ] Defaults are exact.
  - [ ] Bad numbers are refused.
- **Test plan:** a default test; a conversion test; a bad-number test.
- **Sources:** `packages/core/src/leagues/mutation-args.ts:95` to `:112`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The form uses the user's numerals.

### SOC-2477 Duel prompt specs

- **Parent / sub-features:** SOC-2473.
- **What it does:** A duel prompt is written as id, question and accepted answers.
- **Rules and edge cases:**
  - 1. 1. The spec is three parts split by double colons.
  - 2. 2. Answers are split by a pipe and trimmed.
  - 3. 3. Empty answers are dropped.
  - 4. 4. An empty id, question or answer list is refused.
  - 5. 5. A spec with the wrong number of parts is refused.
  - 6. 6. More than one prompt is allowed with repeated flags.
  - 7. 7. Prompts are practice questions, with no money and no ranking.
  - 8. 8. A test parses q1::2+2::4|four and asserts two answers, and a two-part spec fails.
- **Data:** none.
- **API and events:** none.
- **UI:** a prompt editor.
- **Repo placement:** `packages/core/src/leagues/mutation-args.ts:41`.
- **Dependencies:** SOC-2473.
- **Acceptance:**
  - [ ] Parts are exact.
  - [ ] Empty parts are refused.
- **Test plan:** a three-part test; an answers test; a bad-spec test.
- **Sources:** `packages/core/src/leagues/mutation-args.ts:40` to `:53`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Prompts may be Arabic, and the double colon split is safe for it.

### SOC-2478 Member management commands

- **Parent / sub-features:** SOC-2473.
- **What it does:** Remove, unblock and transfer take one member handle.
- **Rules and edge cases:**
  - 1. 1. Commands are remove-member, unblock-member and transfer-founder.
  - 2. 2. Each needs exactly one handle.
  - 3. 3. The schema decides who may run each, in the authority, per the authority lane.
  - 4. 4. A parse never decides permission.
  - 5. 5. Transfer of founder needs a confirm step in the UI, `proposal`.
  - 6. 6. A removed member is told in a plain way.
  - 7. 7. A remove is never public.
  - 8. 8. A test asserts remove-member with no handle fails and with one handle parses.
- **Data:** none.
- **API and events:** none.
- **UI:** a member menu.
- **Repo placement:** `packages/core/src/leagues/mutation-args.ts:98` onward `[unverified]` exact lines.
- **Dependencies:** SOC-2473.
- **Acceptance:**
  - [ ] Parsing does not grant permission.
  - [ ] Handles are required.
- **Test plan:** a no-handle test; a one-handle test; a permission-split test.
- **Sources:** `packages/core/src/leagues/mutation-args.ts:1` to `:25`.
- **Baseline:** `[x]` the grammar is documented, details `[unverified]`.
- **Arabic and RTL:** The menu mirrors.
