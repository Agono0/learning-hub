# 14.14 Automation actions and templates

**Status:** reachable - `packages/core/src/automations/actions.ts` exists and the import graph reaches it; `packages/core/tests/events.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `23bd383f` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what a rule can actually do once its trigger fires and conditions hold: the closed list of actions and the contract each one has, the field mapping a create action needs, and the template that starts a rule from a known shape. The rule model, the run-as principal and the pause-on-owner-leave rule are `05-automation-engine.md` (AUE-001); ordering, retries and loop protection are AUE-004 to AUE-006; outgoing webhooks are `06-webhooks-and-events.md`; the dry run is AUE-007.

Read in the tree before writing:

- `packages/core/src/events.ts` is the typed event bus (`HubEventMap`, `eventBus`, `createEventBus`), and its stated contract (synchronous dispatch, isolated listener failures, no ordering between events) is what an action may rely on.
- `packages/core/src/notification-center/` is the delivery path behind the notify action; `packages/core/src/reminders/` and `reminders.ts` are the time path; `packages/core/src/ics.ts` is the calendar path.
- `packages/db/src/schema.ts` has no automation table, so the action record and the template table are `[ ]` new with a migration placeholder.
- `05-automation-engine.md` AUE-001 rules 3, 4 and 5 already state ordering, run-as and owner removal; nothing in this file restates them.

### AUA-001 The action list is closed, and each action states what it changes

- **Parent / sub-features:** root of 14.14. Children AUA-002 (create actions and field mapping), AUA-003 (templates).
- **What it does:** A rule picks from a fixed, documented list of actions, and the builder shows for each one what it writes, what it reads and what it returns to the next action.
- **Rules and edge cases:**
  - 1. The list is closed at a stated version: notify, create a page, create a database row, update a field on the triggering record, add a tag, send an email through the workspace's own mail path, call a webhook, and create a task or reminder. An action outside the list cannot be added by a user.
  - 2. Each action declares its inputs, its outputs and the capability it needs, and the builder shows the capability before the action is added, so an action the rule's owner cannot perform is visible at authoring time rather than at 3 a.m.
  - 3. An action that writes states which object type it writes and whether it can write to a different workspace: it cannot (AUE-001 rule 9).
  - 4. Outputs are typed and named, so a later action can reference an earlier one's output by name, and a reference to a name that no action produced is a validation error.
  - 5. The notify action respects the recipient's own notification settings and never bypasses a mute; a rule that would notify a muted person records that it was suppressed rather than silently dropping it.
  - 6. The email action sends from the workspace's own mail path with the workspace's own identity, never from a personal address of the owner, and the sent copy is visible in the workspace's mail history.
  - 7. The webhook action is the one in `06-webhooks-and-events.md` and reuses its signing and retry rules instead of having its own.
  - 8. An action's failure is reported with the action's name and its index in the list, so a run history line is readable without opening the rule.
  - 9. An action cannot delete a page or a database row in this version, and the builder says deletion is not an available action rather than leaving the gap unexplained.
  - 10. A test adds each action from the list and asserts its declared capability is checked against the owner.
  - 11. A test references an output name no action produced and asserts a validation error.
  - 12. A test notifies a muted person and asserts the run records a suppression instead of sending.
- **Data:** the action catalogue is code, not a table; the run record stores the action index and name (`new`).
- **API and events:** `GET /api/automations/actions` returning the catalogue with inputs, outputs and capabilities (`new`). Events `automation.action.failed`, `automation.action.suppressed`.
- **UI:** the builder's action picker with the capability line, and the run history line naming the action.
- **Repo placement:** core `packages/core/src/automations/actions.ts` (`new`), tests (`new`).
- **Dependencies:** AUE-001, AUE-004, AUE-005, WHK-001, NTF-001, PRM-003.
- **Acceptance:**
  - [ ] The list is closed and stated.
  - [ ] Each action declares inputs, outputs and capability.
  - [ ] A reference to an unproduced output is a validation error.
  - [ ] A muted recipient produces a recorded suppression, not a send.
  - [ ] Deletion is absent and the builder says so.
- **Test plan:** a per-action capability test; an output-reference test; a mute-suppression test; a run-line readability test.
- **Sources:** our design; the notification, reminder and calendar paths were read in the tree. Automation shapes in `../research/coda-inventory-02-automations-packs-pricing.md` are a comparison only and that file is flagged provisional.
- **Baseline:** `[ ]` no action catalogue exists.
- **Arabic and RTL:** Action names are translated; outputs and field keys stay Latin identifiers.

### AUA-002 A create action maps every required field, and refuses at authoring when it cannot

- **Parent / sub-features:** AUA-001. Children AUA-002.1 (mapping), AUA-002.2 (required fields).
- **What it does:** When a rule creates a page or a database row, the author maps each required field to a value, a trigger field or an earlier action's output, and the builder refuses to save a rule with a required field unmapped.
- **Rules and edge cases:**
  - 1. The mapping screen lists the target's fields in their own order, marks which are required, and shows the type each accepts.
  - 2. A value can be a literal, a field from the trigger, or an output from an earlier action; anything else is not offered.
  - 3. A type mismatch is refused at authoring, such as a text value into a date field, and the refusal names the field and both types.
  - 4. A required field left unmapped blocks saving, and the builder lists every unmapped required field rather than the first.
  - 5. A select field only accepts one of its own options, and an option removed after the rule was saved makes the rule invalid with the field named rather than writing a value the target does not have.
  - 6. A relation field maps to a record id and states what happens when that record no longer exists: the action fails with a stated reason, and it does not create a dangling relation.
  - 7. The target's own validation runs at authoring against a sample, so a rule that would always fail is caught before it is enabled.
  - 8. A create action records what it created in the run history with a link, so a user can find the page a rule made.
  - 9. A test saves a rule with one required field unmapped and asserts saving is refused and every unmapped field is listed.
  - 10. A test maps a text value into a date field and asserts the refusal names both types.
  - 11. A test removes a select option after saving and asserts the rule is invalid with the field named.
- **Data:** mapping is stored inside the rule's `actions JSON` (AUE-001); the run record stores created object ids (`new`).
- **API and events:** part of `POST /api/automations` validation (`new`). Events `automation.invalidated`.
- **UI:** the mapping screen inside the builder's action panel.
- **Repo placement:** core `packages/core/src/automations/mapping.ts` (`new`), tests (`new`).
- **Dependencies:** AUA-001, AUE-003, DBS-001 (database property and type model), AUE-007.
- **Acceptance:**
  - [ ] Every required field must be mapped before saving.
  - [ ] All unmapped required fields are listed, not only the first.
  - [ ] A type mismatch names the field and both types.
  - [ ] A removed select option invalidates the rule with the field named.
  - [ ] A missing relation target fails with a stated reason and creates no dangling relation.
- **Test plan:** an unmapped-required test; a type-mismatch test; a removed-option test; a missing-relation test; a created-object-link test.
- **Sources:** our design.
- **Baseline:** `[ ]` no mapping or validation exists.
- **Arabic and RTL:** Field labels are the user's own text with their direction; the mapping table mirrors and keeps value columns aligned.

### AUA-003 A template is a rule with placeholders and no credential, previewed before it is created

- **Parent / sub-features:** AUA-001. Children AUA-003.1 (placeholders), AUA-003.2 (preview).
- **What it does:** A template starts a rule from a known shape, with placeholders the user fills, a preview of what it would have done against recent real events, and no stored secret of any kind.
- **Rules and edge cases:**
  - 1. A template states its trigger, its conditions and its actions, and every placeholder is marked and explained in one line.
  - 2. A template never contains a token, a password, a webhook URL with a secret in it or an email address; a template that needs an endpoint asks for it and stores it as the user's own, with the secret held where webhook secrets are held (`06-webhooks-and-events.md`).
  - 3. Creating a rule from a template runs the same validation as an authored rule (AUA-002), so a template cannot produce an invalid rule.
  - 4. The preview replays the template against the last stated number of matching events and shows what would have happened, using the dry run (AUE-007) rather than a second mechanism.
  - 5. A template that would write on every matching event says so in its description, with the approximate volume from the preview, so a user does not enable a rule that creates hundreds of rows.
  - 6. The starter list is short and stated: a form submission notification, a new row into a tracking database, a weekly digest of new rows, and a task when a page is marked stale. Nothing beyond that list is offered in this version.
  - 7. A rule created from a template is an ordinary rule afterwards: it can be edited, paused and deleted like any other, and it carries no link back that would let a template change it.
  - 8. The template's own version is recorded on the created rule, for explanation only, and a newer template never rewrites an existing rule.
  - 9. A test creates a rule from each starter template and asserts it validates and previews.
  - 10. A test asserts no template contains a secret field, by scanning the template list for endpoint or token fields.
  - 11. A test asserts a rule created from a template can be edited without affecting the template.
- **Data:** templates are code shipped with the app, not user data; the created rule stores `template_id` and `template_version` (`new`).
- **API and events:** `GET /api/automations/templates`, `POST /api/automations/from-template` (`new`). Events `automation.created`.
- **UI:** the template list with a one-line description each, and the preview panel.
- **Repo placement:** core `packages/core/src/automations/templates.ts` (`new`), tests (`new`).
- **Dependencies:** AUA-001, AUA-002, AUE-007, WHK-002, FRS-001.
- **Acceptance:**
  - [ ] Every placeholder is marked and explained.
  - [ ] No template stores a secret or an address.
  - [ ] Creating from a template validates like an authored rule.
  - [ ] The preview uses the dry run and shows volume.
  - [ ] A created rule is independent of its template.
- **Test plan:** a per-template create-and-preview test; a secret-scan test; an independence test; a volume-statement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no template list exists.
- **Arabic and RTL:** Template names and descriptions are translated; placeholder names stay Latin.
