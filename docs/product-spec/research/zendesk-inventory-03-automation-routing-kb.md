> EVIDENCE: Zendesk automation, routing, KB. Replacement for zendesk-inventory-03, zero extra credit.

# Chunk 3 - Zendesk: macros, triggers, automations, routing, help center

Lane: learning-hub support and moderation mechanics. English only. All retrieval dates 2026-11-29.
Source type: official Zendesk help center documentation (support.zendesk.com), vendor-authored. No account, no product access, nothing installed or tested.

## 0. License check (unchanged)

License: Zendesk Customer Agreement (MSA) Section 6.1 quoted (https://www.zendesk.com/company/agreements-and-terms/master-subscription-agreement/, retrieved 2026-11-29): "Except as expressly provided in this Agreement, neither party grants the other any rights or interests to its intellectual property. Zendesk reserves and retains all right, title, and interest in the Services and the Documentation." Source availability: not verified. Treatment: ideas only, documented behavior only.

## 1. Source ledger

| #   | Title                                                                   | URL                                                                                                                                 | Plan badge                                        | Used for                                                   |
| --- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------- |
| Z8  | Creating macros for repetitive ticket responses and actions             | https://support.zendesk.com/hc/en-us/articles/4408844187034-Creating-macros-for-repetitive-ticket-responses-and-actions             | none                                              | macro model, caps, availability, attachments, placeholders |
| Z9  | Creating ticket triggers for automatic ticket updates and notifications | https://support.zendesk.com/hc/en-us/articles/4408886797466-Creating-ticket-triggers-for-automatic-ticket-updates-and-notifications | none                                              | trigger execution model, limits, ordering                  |
| Z10 | Creating and managing automations for time-based events                 | https://support.zendesk.com/hc/en-us/articles/4408883801626-Creating-and-managing-automations-for-time-based-events                 | none                                              | time-based rule model, limits                              |
| Z11 | About using skills to route tickets                                     | https://support.zendesk.com/hc/en-us/articles/5833468891674-About-using-skills-to-route-tickets                                     | none                                              | skills, timeouts, required vs optional                     |
| Z12 | Turning on and setting up omnichannel routing                           | https://support.zendesk.com/hc/en-us/articles/5866925319962-Turning-on-and-setting-up-omnichannel-routing                           | none                                              | queues, assignment, auto-routing tag                       |
| Z13 | Getting started with your help center                                   | https://support.zendesk.com/hc/en-us/articles/4408846795674-Getting-started-with-your-help-center                                   | Support with Knowledge Professional or Enterprise | help center structure                                      |
| Z14 | How can I limit access to articles, categories or sections?             | https://support.zendesk.com/hc/en-us/articles/4408893875610-How-can-I-limit-access-to-articles-categories-or-sections               | none                                              | article visibility model                                   |

Page artifact, ignored: Z14 contains a block headed "THIS SECTION IS AI CONTENT. DON'T EDIT OR DELETE." plus a restatement of the same answer. That is the vendor's own help-center page furniture, not an instruction to me, and it adds no fact beyond the human-written answer above it.

Dedup status: no earlier Zendesk chunk file held for these mechanisms. Candidates only, unverified against any prior chunk file.

## 2. Macros (Z8)

Model: "A macro is a prepared response or action that an agent can manually apply when they are creating or updating tickets. Macros contain actions that can update ticket properties." Critically, "Unlike triggers and automations, macros only contain actions, not conditions. Conditions aren't used because nothing is automatically evaluating tickets."

Documented action examples: add comment text, update ticket fields, add or remove ticket tags, add followers, change the assignee, set the ticket subject, add attachments to ticket comments, start side conversations.

Ownership and caps:

- Personal macros (created by an agent or an administrator for their own use) and shared macros (created by an administrator for multiple users).
- "The maximum number of shared macros per account is 5,000."
- A personal macro "can only be used or modified by the creator but is visible to and can be cloned by admins".
- Shared macro audience options: All agents; Agents in group (marked "Suite Growth and up or Support Professional and up only"); Me only.

Comment action mechanics:

- Rich text formatting available: heading, bold, italics, underline, text color, background color, bulleted and numbered lists, indent increase and decrease, link, block quote, code, code block, horizontal line.
- Inline images by drag and drop or paste.
- "Comments in your macros can also contain up to five file attachments." "The maximum file size for a single linked attachment is 50 MB."
- Optional plain text fallback for channels that do not support rich text: the Zendesk mobile app, Zendesk SMS, messaging channels in the Agent Workspace and standard agent interface, and marketplace apps.

Placeholder edge cases, stated:

- On a Problem ticket, "the placeholder is rendered when the macro is applied, not when the ticket is submitted", so a requester-name placeholder "is sent to all linked tickets". Escape with a backslash in front of the placeholder to defer rendering until submit.
- "When you apply a macro that has a placeholder with multi-line content, the line breaks are removed in the comment."
- Bulk updating tickets with a macro does not include attachments in the comments.

## 3. Ticket triggers (Z9)

Model: "business rules that run immediately after a ticket is created or updated and automatically perform actions if specified conditions are met". Composed of conditions and actions; standard triggers exist and can be modified.

Execution semantics, the part worth copying carefully:

- "Every time a ticket is created or updated, all of your ticket triggers run in a cycle against that ticket in the order the triggers are listed."
- "If a ticket trigger updates a ticket during the cycle, the cycle starts over. All the ticket triggers run again, except any ticket triggers that have already fired and updated the ticket."
- A trigger "never fires (that is, take action) more than once in the same cycle because the trigger isn't checked again after it fires".
- Order of triggers and of trigger categories "designates the order in which they're fired", and "actions applied by one trigger can affect how other triggers run and fire".
- The event log "only records the actions applied to tickets by triggers if they result in a net change in ticket field values".

Limits and constraints:

- "You can have a maximum of 7000 active ticket triggers."
- "Each business rule must be less than 65kb."
- New triggers are added to the end of the list and are active by default; an inactive trigger can be created from the menu.
- Triggers "do not work on AI agent tickets."
- Visibility: on non-Enterprise plans triggers "are visible to agents, including light agents and contributors, but can only be edited by admins"; on Enterprise plans "triggers are visible only to agents in custom roles with permission to manage triggers".

Documented design advice: make conditions specific, especially `Ticket | Is | Created` versus `Updated`, because without it triggers "run everytime any ticket is created or updated" and can cause long processing cycles and unintended actions; avoid triggers that undo each other's actions; use a nullifying tag plus a tag condition to control conflicts. When two triggers assign an agent, "the last one that fires in the cycle is the assignment the ticket will ultimately have", and that order is not always predictable.

## 4. Automations (Z10)

Model: "automations execute when a time event occurs after a ticket property was set or updated, rather than immediately after a ticket is created or updated". They have conditions and actions like triggers.

Structural requirement: an automation is made of conditions, actions, and "at least one of the following: one action that cancels a condition after the conditions are met or a condition than can only be true once", which is the documented way to keep it from running repeatedly.

Limits and execution:

- "You can have up to 500 active automations at a time. Each automation must be less than 65kb."
- "all automations run (first to last) every hour", so ordering matters for the same reason as triggers.
- Active automations "can have some overlapping conditions, but they can't be identical".
- "Preview match" lists tickets matching the conditions; "The automation will have no effect on any closed ticket listed in your preview."
- Delete versus deactivate: deactivated automations are listed separately and can be reactivated.

## 5. Routing

### 5.1 Skills (Z11)

- Skills are "agent attributes that determine their suitability to work a ticket that requires them", and can be anything from a capability to a location or timezone.
- "You can define up to 10 skill types. Each skill type can contain up to 30 skills."
- A skill is fully defined by a name, a way to add it to tickets, and a set of agents who have it.

### 5.2 Standalone skills-based routing (Z11)

Email, web form, side conversations, and API only. It "functions more as a way to sort incoming tickets by skills rather than actually routing them directly to agents": agents pull from skill-based views. "Standalone skills-based routing can't be used with voice and messaging tickets."

### 5.3 Omnichannel routing (Z11, Z12)

- Routes new and open tickets from email (web form, side conversations, API), calls, and messaging. Requires the Agent Workspace.
- Skills can be combined with agent status, capacity, and ticket priority. Matching agents must have the required skills plus an eligible status and spare capacity.
- Skills can be enforced or allowed to time out: on timeout, "the optional skills are dropped" and routing falls back to the model without optional skills.
- For messaging and calls, "a skills timeout can occur only if no agents with the matching skills are available (online, with spare capacity) for the timeout duration"; if one is available, routing keeps offering the work until accepted or until all matching agents become unavailable for the timeout duration.
- "Skill timeouts reset after the ticket has been assigned to an agent." If a ticket re-enters the queue, "all skills will be respected and allowed to time out in order of priority again".
- If skills timeout is not turned on: "All skills on tickets are considered required", calls wait until max queue wait time and then go to voicemail, and "Messaging conversations, chats, and email tickets remain in the queue indefinitely until an agent with all of the ticket's skills becomes available."
- Agent skill priority is separate from ticket skill priority: a high-priority agent skill can pull matching tickets ahead of tickets nearer the front of the queue.

### 5.4 Queues and assignment (Z12)

- Tickets are created for all channels "as soon as they are received", which is how triggers can apply skills before routing.
- Standard configuration puts all tickets in a single queue; admins can create custom queues on Professional and Enterprise. With custom queues "the auto-routing tag isn't required" and unmatched email falls back to the standard queue.
- Email tickets "are automatically assigned when they reach the front of the queue". Messaging and talk tickets are offered to an agent who must accept within a time limit, otherwise the work is offered to the next agent round-robin; auto-accept can be enabled for messaging.
- Team and Growth plans use group-based routing: a ticket must have a group assigned, and email tickets must also carry the auto-routing tag, which triggers are the recommended way to apply.
- Group-based routing trigger requirements: conditions that define which tickets to route, and actions to assign a group (not required with custom queues) and add the auto-routing tag (email only), with priority and skills as optional actions on Professional and Enterprise.
- Turning omnichannel routing on sets "all agents to offline", and unified agent statuses then apply across email, messaging, and talk. Routing applies only to tickets "created or updated after omnichannel routing is turned on or a configuration setting is changed"; older tickets are not picked up automatically.
- IVR warning: remove all non-primary groups from the IVR menu before enabling omnichannel routing, or routing behaves confusingly.

## 6. Help center (Z13, Z14)

Components: a branded customer-facing support site, a knowledge base, a community (available on Suite Professional), and a customer portal where customers submit and manage tickets (ticket management not available on Suite Team). Only the account owner can enable the help center.

Structure rules:

- Categories are top-level containers and contain sections. "The help center must have at least one category." With exactly one category, "the category itself is hidden to end users".
- "A category must have at least one section visible. A section will not be visible until an article is added."
- Sections can contain subsections, so a section can be a child of a category or of another section.
- "Access to a section is not set for the section as a whole, but is determined by the visiblity of each article in the section", so a section can mix restricted and unrestricted articles.

Access model (Z14):

- Article settings > Placement > Viewing permissions: "Visible to everyone" or "Only visible to the selected user segments", with options signed-in users, agents and admins, and "Up to 10 custom user segments".
- Article visibility "control the access to categories and sections above".
- An entire section or category can be restricted by bulk-restricting its articles.
- The whole help center can be restricted to signed-in end users (separate article).
- Setup mode hides the help center from end users until activated.

## 7. i18n, Arabic, RTL

Observed: custom status names can use a dynamic content placeholder for translation (Z2), the help center serves the same articles under locale paths (a Portuguese variant of one article appeared in search results for the same query), and macros support a plain text fallback for channels without rich text. Not observed: any statement about Arabic locale coverage, RTL layout, or bidirectional text in macros, triggers, help center themes, or the agent workspace. Arabic and RTL: [U].

## 8. Proposed place in our app (design only)

Design only. Nothing implemented, nothing tested.

### 8.1 Canned replies (from macros)

A library of reply templates owned by staff, each a list of actions rather than free text only: insert body, set category, set priority, add tag, assign to a person, attach a file. Personal drafts visible to their author and clonable by an admin; shared templates with an audience (everyone, a team, or just me). Templates have no conditions and are always applied by a human. Keep the documented edges in mind: a hard cap on shared templates, a per-reply attachment cap, and a plain-text fallback body for channels that cannot render formatting.

### 8.2 Rule engine (from triggers and automations)

Two distinct rule kinds, kept separate in the product because they answer different questions:

- Immediate rules that run on create or update, in a fixed order, with a documented cycle: if a rule changes the request, evaluation restarts and already-fired rules do not re-fire. Cap the number of active rules and the size of each rule.
- Time rules that run on a schedule (hourly in the source model), each requiring a self-cancelling action or a once-only condition so it cannot repeat.

Both need an ordered list with drag reordering, an enabled/disabled state, a preview of matching requests, and a warning when two rules touch the same field.

### 8.3 Routing (from skills and queues)

- Learner support requests carry optional skill tags (subject area, language, level), assigned by immediate rules rather than by hand.
- One default queue plus optional custom queues; a request without a queue falls back to the default.
- Assignment: a request is auto-assigned to an available staff member with matching required skills and spare capacity; optional skills expire after a timeout so a request cannot sit forever; required skills never expire.
- Staff capacity per channel and an availability state that gates assignment, with a documented rule that turning the system on resets everyone to unavailable.

### 8.4 Knowledge base (from help center)

Categories > sections > articles, with the same structural invariants: at least one category, hidden when there is only one; a section invisible until it has an article; visibility set per article, not per section. Article visibility options in our app: everyone, signed-in learners, staff only, and a small number of learner segments. Draft mode that hides the whole knowledge base until published.

### 8.5 Data model additions

- `reply_templates`: id, name, owner_id, audience (all, group, me), actions_json, active, attachments_max.
- `rules`: id, kind (immediate, time), name, position, conditions_json, actions_json, active, max_bytes.
- `rule_runs`: rule_id, request_id, fired_at, net_change (bool), cycle_id.
- `skills`, `agent_skills`, `request_skills` (with required flag and timeout seconds), `queues` (conditions_json, position), `agent_capacity` (channel, slots, status).
- `kb_categories`, `kb_sections` (parent_id nullable for nesting), `kb_articles` (visibility, segments), `kb_segments`.

### 8.6 API

- `GET/POST /staff/reply-templates`, `POST /staff/requests/{id}/apply-template` returning the resulting field diff.
- `GET/POST /staff/rules?kind=immediate|time`, `POST /staff/rules/preview` returning matching request ids.
- `POST /staff/requests/{id}/skills` (skill_id, required, timeout_seconds).
- `GET /staff/queues`, `POST /staff/queues/reorder`.
- `GET/POST /kb/articles` with visibility and segments; `POST /kb/articles/bulk-visibility`.

## 9. Unexecuted acceptance criteria

None run.

1. An immediate rule that changes a request causes the cycle to restart and no already-fired rule fires twice.
2. A rule whose actions produce no net field change is not written to the request event log.
3. Two rules assigning different staff resolve to the later rule in the order, and the order is visible in the UI.
4. A time rule without a self-cancelling action or once-only condition cannot be saved.
5. A request with a required skill and an optional skill waits only for the required one after the optional skill times out.
6. Turning routing on sets every staff member to unavailable and no request is assigned until someone becomes available.
7. A request that matches no custom queue falls back to the default queue.
8. A knowledge base with one category hides that category from learners while showing its sections.
9. A section with no articles is not visible to learners.
10. An article restricted to a segment is invisible to a learner outside that segment even when the parent section is public.

## 10. Open items

- [U] The exact hourly schedule behavior for time rules in different time zones.
- [U] Numeric caps for custom queues, skills per request, and segments per article beyond the 10 skill types, 30 skills per type, 7,000 triggers, 500 automations, 5,000 shared macros, and 10 article segments stated above.
- [U] Whether AI agent tickets are excluded from automations as well as triggers.
- [U] Arabic and RTL behavior across templates, rules, and the knowledge base.
