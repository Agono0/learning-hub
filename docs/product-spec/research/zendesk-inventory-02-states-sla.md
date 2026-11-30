> EVIDENCE: Zendesk ticket states and SLA, first delivery, docs only.

# Chunk 2 - Zendesk: ticket state machine and SLA mechanics

Lane: learning-hub support and moderation mechanics. English only. All retrieval dates 2026-11-29.
Source type: official Zendesk help center documentation (support.zendesk.com), vendor-authored. No product access, no account, no install, nothing tested.

## 0. License check (unchanged, repeated for the chunk)

- Product: Zendesk Support and related services.
- License: Zendesk Customer Agreement (MSA) Section 6.1, quoted below (https://www.zendesk.com/company/agreements-and-terms/master-subscription-agreement/, retrieved 2026-11-29). Source availability: not verified.
- Quoted line, Section 6.1: "Except as expressly provided in this Agreement, neither party grants the other any rights or interests to its intellectual property. Zendesk reserves and retains all right, title, and interest in the Services and the Documentation."
- Also Section 2.2(iv): customers will not "reverse engineer, decompile, disassemble, or seek to access the source code or non-public APIs to the Services".
- Treatment: ideas only, documented behavior only. No Zendesk source, API internals, or non-public material was consulted.

## 1. Source ledger

| #   | Title                                                       | URL                                                                                                                     | Plan badge shown                        | Used for                                                   |
| --- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------- |
| Z1  | About the ticket lifecycle and ticket statuses              | https://support.zendesk.com/hc/en-us/articles/8263915942938-About-the-ticket-lifecycle-and-ticket-statuses              | none                                    | statuses, transitions, closing, reopening, follow-up       |
| Z2  | Creating custom ticket statuses                             | https://support.zendesk.com/hc/en-us/articles/4412575861018-Creating-custom-ticket-statuses                             | Support: Team, Professional, Enterprise | custom status fields and limits                            |
| Z3  | Defining SLA policies                                       | https://support.zendesk.com/hc/en-us/articles/4408829459866-Defining-SLA-policies                                       | none                                    | policy structure, seven metrics, minimum target, reopening |
| Z4  | Customizing your SLAs with advanced settings                | https://support.zendesk.com/hc/en-us/articles/7412192349466-Customizing-your-SLAs-with-advanced-settings                | none                                    | activation and fulfillment options                         |
| Z5  | Ordering SLA policies                                       | https://support.zendesk.com/hc/en-us/articles/5610005534618-Ordering-SLA-policies                                       | Support: Professional, Enterprise       | one policy per ticket, tie-breaking, ordering              |
| Z6  | Managing SLA policies                                       | https://support.zendesk.com/hc/en-us/articles/5610005959962-Managing-SLA-policies                                       | none                                    | edit, clone, delete behavior on live tickets               |
| Z7  | Viewing and understanding SLA targets                       | https://support.zendesk.com/hc/en-us/articles/4408832852122-Viewing-and-understanding-SLA-targets                       | Support: Professional or Enterprise     | target states, badge colors, rounding, retro-apply         |
| Z8  | Creating macros for repetitive ticket responses and actions | https://support.zendesk.com/hc/en-us/articles/4408844187034-Creating-macros-for-repetitive-ticket-responses-and-actions | none                                    | macro model, shared macro cap, availability                |

Dedup status: I hold no earlier Zendesk chunk file. Every item is a candidate, unverified against any prior chunk file. Nothing claimed as new or distinct.

## 2. Standard ticket statuses

Six standard statuses, which are also the six status categories (Z1). Visual indicator and stated meaning:

| Status  | Color      | Stated meaning                                                                                                                                                                                                               |
| ------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New     | Orange     | No action has been taken. "After a New ticket's status has been changed, it can't be set back to New."                                                                                                                       |
| Open    | Red        | Assigned to an agent and in progress, waiting for agent action                                                                                                                                                               |
| Pending | Blue       | Agent is waiting for more information from the requester. "When the requester responds and a new comment is added, the ticket status is automatically reset to Open."                                                        |
| On-hold | Dark gray  | Waiting on someone other than the requester. "On-hold is an internal status that the ticket requester never sees. While a ticket is set to On-hold, the requester sees the status as Open." Optional, activated by an admin. |
| Solved  | Light gray | Agent has submitted a solution                                                                                                                                                                                               |
| Closed  | Light gray | Closed by the system, requester can no longer reopen it, "Tickets can't manually be set to Closed."                                                                                                                          |

Additional status: accounts created on or after 2024-02-13 "may have" In Progress, depending on admin configuration. [U] the exact conditions and whether In Progress is a status or a category, since the page does not define it further.

## 3. Lifecycle rules (Z1)

- A ticket arrives as New; assignment moves it to Open automatically.
- Status can move back and forth between Open, Pending, and On-hold; the lifecycle is not strictly linear.
- A requester reply on a solved ticket reopens it, and it is "automatically assigned to the agent who solved the ticket", unless an admin trigger resets the assignee.
- A response to a closed ticket creates a follow-up ticket, "a new ticket that references the closed ticket and includes most of its data", marked as a follow-up. Agents can also create follow-ups; requesters cannot reopen closed tickets.
- Closing is always done by an automation. "The default automation setting is that a ticket is closed automatically four days after it has been solved." If admins deactivate the closing automations, "the tickets will be closed automatically 28 days after they're solved. This 28-day rule is a system ticket rule that can't be changed and any business rules created to close tickets longer than 28 days won't be honored."
- A ticket solved with a custom status in the Solved category "retains that ticket status even after they are closed", so the closed state can coexist with a displayed status that is not Closed. Closed tickets are marked with an icon in views.
- Closed tickets can be modified only in certain cases the page references but does not enumerate on the retrieved page. [U] the modification exceptions.

## 4. Custom ticket statuses (Z2)

Configuration options, exactly as documented:

- Category: one of New, Open, Pending, On hold, Solved. "You cannot assign a ticket status to the New or Closed status categories." Category "is editable only when you're creating a new ticket status" and "Once you save your changes, you can't move it to a different status category." The On hold category appears only if On-hold is activated.
- Name (agent view): 48 character limit; names of 35 characters or longer are truncated "on the Submit button, in the status picker, on ticket tabs, and in the Status column of a view".
- Description (agent view).
- "Show end users a different view": separate end-user name and description.
- "Set as active".
- Statuses are added to all ticket forms or to selected forms.
- Custom status names can be translated with a dynamic content placeholder, example given: `{{dc.custom_ticket_status_pending_review}}`.
- Custom ticket statuses "do not support keyboard shortcuts for saving or updating tickets".
- Reporting: custom status attributes are available in Explore.

## 5. SLA policy structure (Z3)

- A policy consists of conditions and targets. Conditions can use standard and custom fields.
- "Targets are always based on values in the system default Priority field." A ticket "must have a value in the system Priority field (Low, Normal, High, or Urgent)" or "the SLA will not apply, even if all other conditions are met". Custom fields, even one named "Priority", cannot be used as targets. A trigger can set Priority at creation.
- Setup path: Admin Center > Objects and rules > Business rules > Service level agreements > Create policy; name, optional description, conditions, then targets per priority.
- "The minimum target time you can set is 15 seconds. You can enter hours, minutes, or seconds."
- "Hours of operation" can be set to calendar hours or business hours per priority.
- A policy does not need a target for every metric.
- Ordering guidance: most restrictive policies at the top, least restrictive at the bottom.

## 6. The seven SLA metrics (Z3)

All metrics have standard criteria that control activation and fulfillment, and "Metrics' standard criteria can't be changed."

### 6.1 First reply time

Time between ticket creation and the first public comment from an agent or autoreply. Starts when the customer submits, stops when an agent makes a public reply. If an agent creates a ticket on behalf of a customer with an internal note, the target starts when the customer makes a public comment. "The first reply time is not calculated on tickets if the agent creates the ticket with a public comment" because the target is immediately satisfied and no achievement is recorded. If a light agent makes the first comment with an internal note, the target "starts at their comment and runs through the next public agent comment."

### 6.2 Next reply time

Time between the oldest unanswered customer comment and the next public comment from an agent or autoreply. Starts at the oldest unanswered customer comment, stops when an agent makes a public comment. Requires First reply time to be active on the policy (Z4).

### 6.3 Periodic update

Time between each public comment from agents, resetting after each public agent comment. It measures how often customers get updates.

### 6.4 Pausable update

Time between each public comment from agents "when a ticket is in a New, Open, or On-hold ticket status". Applies when an agent makes the first public comment with the ticket in New, Open, or On-hold. "It pauses when the ticket is changed to the Pending status. It resumes when the status is changed to Open or On-hold with either a public comment or an internal note." Targets "will not start until there is a public comment from an agent (or autoreply) and the ticket is not in a Pending state." Documented edge case: "If an agent adds a public comment and marks the ticket as Pending in the same event, the metric will not be applied to the ticket until the ticket is first submitted in a New, Open, or On-hold status with a public comment."

### 6.5 Requester wait time

"the combined total time spent in the New, Open, and On-hold ticket statuses". Starts at creation, stops when solved, "pauses when the ticket has a Pending status".

### 6.6 Agent work time

"the combined total time spent in the New and Open ticket statuses". "This metric pauses when the ticket has an On-hold or Pending status."

### 6.7 Total resolution time

Entire lifecycle from creation to solved, including Pending. "It doesn't pause on any ticket status changes, except for when the ticket is changed to the Solved status." If a ticket is solved and then reopened, "the time spent in the Solved ticket status is treated as a pause and doesn't count towards the target."

### 6.8 Combining metrics (Z3)

Recommended: pick only one resolution metric (requester wait, agent work, or total resolution). Next reply time and periodic update can both be active; the badge "will display the metric closest to becoming breached."

## 7. Advanced settings (Z4)

Available for First reply time, Next reply time, and Periodic update only. They "change the logic for when an SLA metric is activated or fulfilled on an individual policy basis" and are "applied in addition to the metric's standard criteria"; standard criteria remain and cannot be removed.

First reply time, additional activation options: any ticket created for an end user with a public comment (requester must be an end user or customer, also applies to voicemail tickets, but voicemail needs "New live call recordings are public" enabled); any ticket created for an end user with an internal note (submitter must be a team member but not a light agent, requester must be an end user); a light agent forwarding an end-user email to create a ticket; an agent creating a ticket for themselves as requester (submitter and requester both team members, and "the agent creating the ticket can't fulfill the target").

First reply time, additional fulfillment: an agent or light agent adds an internal note; a system generated internal note can also fulfill it.

Next reply time, additional activation: any end user replies and the reply is added as an internal note (the replying end user need not be the requester); an agent who is the requester leaves a new comment, public or internal; a light agent requester adds an internal note, but only if both the "agent creates a ticket for themselves" setting and the first reply internal-note fulfillment option are selected.

Next reply time, additional fulfillment: an agent who is not the requester adds an internal note.

Periodic update, additional activation: an agent adds an internal note (standard, custom, or light agent).

Change management rule: advanced settings "take effect the next time a ticket that matches the policy's criteria is created or updated" and "SLA policy changes only apply when tickets are subsequently created or updated. They are never retroactively applied." Editing an existing policy can change reporting, so the doc suggests noting the change date or creating a new policy and reordering so the old one stops applying.

## 8. Policy application and ordering (Z5, Z6)

- "at any given time a single ticket can only have one SLA policy and one group SLA applied to it". Overlapping policies are allowed; "we'll use the order of the policies to break any ties".
- Group SLAs are Enterprise-only and define a target ownership time for a group, also called Operational Level Agreements.
- A newly created or cloned policy is "added to the bottom of the list".
- Editing or deleting a policy: it "continues to apply to any tickets to which it was already applied". Reapplying the edited policy requires updating the tickets, for example by changing their priority.

## 9. SLA target states and badges (Z7)

Target states: Active (metric not yet completed), Paused (clock temporarily paused, for example Requester Wait Time when the ticket goes Pending), Closed (metric completed). Each has a breached variant, so a target "can be both active and breached, or paused and breached, or closed and breached".

Badge colors by time remaining: "Green: Greater than 15 minutes", "Amber: Fewer than 15 minutes", "Red: 0 minutes (the SLA has been breached)".

Rounding: badges "round to the nearest minute, hour, or day, with the exact halfway point rounding down". Examples given: 1:30:00 becomes a 90m badge, 1:31:00 becomes 2h, 36:30:00 becomes 36h, 36:31:00 becomes 2d.

Blank and negative cases: blank when no policy applies or all targets are closed; a negative value such as -15m or 4h appears in red once breached; a pause icon appears when the next target is paused, green if not yet breached and red if already breached; with multiple active targets "the soonest expiring target displays", including already breached ones.

Calendar versus business hours: "The SLA badge will always show the hours until the targets are due in calendar hours and days, but the target due date will be based on the hours as defined in your SLA policies and business hours." Example: a target of eight business hours set on a Friday afternoon "rolls over to Monday morning and the badge will show three days".

Retro-application behavior, stated precisely: if an SLA is applied well after creation, it "uses the ticket's metrics to calculate its targets, rather than starting from the time it is applied". Example: ticket submitted 9 AM, SLA applied at 12 PM with a 1h first reply requirement "will immediately appear as breached", but "the breach time itself starts counting from when the SLA policy is applied".

Events: each time a policy or target is applied, removed, or changed, a ticket event appears. "However, no event appears when an SLA is breached or fulfilled."

## 10. Plan availability as printed

- SLAs: Support Professional or Enterprise (Z7 badge).
- Group SLAs: Enterprise (Z7, Z5).
- Custom ticket statuses: Team, Professional, Enterprise (Z2 badge).
- Macros: shared macro audience targeting (All agents, Agents in group, Me only) is limited to "Suite Growth and up or Support Professional and up" (Z8).
- Ticket statuses and the ticket lifecycle are core Support (no badge shown).

## 11. i18n, Arabic, RTL

Observed: custom status names support a dynamic content placeholder for translation; the help center serves the same articles under locale paths (a Portuguese variant of the custom-status activation article appeared in search results for the same query). Not observed: any statement about Arabic locale coverage, right-to-left layout, or bidirectional rendering in the agent workspace, SLA badges, or status pickers. Arabic and RTL: [U].

## 12. Proposed place in our app (design only)

Design only, not implemented, nothing tested. Mapping the mechanics onto a learning app's support desk.

### 12.1 States

Five learner-visible request states, mapped from the documented categories: `new` (created, unclaimed), `open` (claimed, we owe a reply), `waiting_on_learner` (we asked for info; a learner reply returns it to `open` automatically), `waiting_internal` (blocked on a third party such as a payment provider or a teacher; learner sees `open`), `solved` (answer delivered), `closed` (system-closed, learner cannot reopen; a reply creates a linked follow-up).

Rules worth copying literally: a request can never return to `new`; `closed` cannot be set by a human; the closing job is the only path to `closed`; a reply to a solved request reopens it and returns it to the person who solved it unless a rule says otherwise.

### 12.2 Data model

- `support_requests`: id, requester_id, subject, status, status_category, priority (low, normal, high, urgent), assignee_id, group_id, created_at, solved_at, closed_at, follow_up_of.
- `support_messages`: request_id, author_id, visibility (public, internal_note), channel, created_at.
- `sla_policies`: id, name, position, conditions_json, hours_mode per priority.
- `sla_targets`: policy_id, metric (first_reply, next_reply, periodic_update, pausable_update, requester_wait, agent_work, total_resolution), priority, seconds, hours_mode.
- `sla_target_instances`: request_id, policy_id, metric, state (active, paused, closed), breached_at, due_at, paused_total_seconds.
- `request_events`: request_id, kind (status_change, policy_applied, target_applied, target_removed, assigned), actor, at.

The event rule to keep: log policy and target application and changes, but do not log breach or fulfillment as events, because those are derived from the target state.

### 12.3 API

- `POST /support/requests` (subject, message, priority default), returns request with initial status `new`.
- `PATCH /support/requests/{id}` accepting status, priority, assignee, group, with a server rule rejecting `new` after any change and rejecting `closed`.
- `POST /support/requests/{id}/messages` with visibility public or internal_note; internal notes must not affect the learner-facing badge except through the documented advanced options, which we would expose per policy.
- `GET /support/requests/{id}/sla` returning each target's state, due_at, remaining seconds, and a computed badge bucket (green over 15 minutes, amber under 15 minutes, red breached).
- `GET /support/sla/policies` ordered by position, with a documented tie-break of "first match wins".

### 12.4 Mechanisms worth adopting, one line each

- A target that pauses on a state rather than being reset, so the clock reflects real waiting.
- Priority as the only driver of SLA targets, with a hard rule that a blank priority means no SLA.
- Badge thresholds that are cheap to read at a glance and that round in a documented direction.
- One resolution metric at a time to avoid three conflicting due times.
- Retro-applied policies that show breached immediately but count the breach from application, so history is not rewritten.

## 13. Unexecuted acceptance criteria

None of these have been run.

1. A request created with a blank priority receives no SLA targets and shows a blank SLA field.
2. A request with priority High receives exactly the High target for each metric defined on the winning policy.
3. Setting a request to `waiting_on_learner` pauses the requester-wait target; a learner reply returns status to `open` and resumes it.
4. An internal note does not fulfill first-reply unless the policy's advanced option is on; with it on, it does.
5. A solved request auto-closes on schedule and cannot be set to `closed` through the API.
6. A learner reply to a solved request reopens it and assigns the original solver; a reply to a closed request creates a follow-up linked to the original.
7. A policy edited after a request was created does not change that request's targets until the request is updated.
8. Badge color flips from green to amber at exactly 15 minutes remaining and to red at 0.
9. With two overlapping policies, the higher-positioned one wins and the ticket shows only one policy.
10. Total resolution time excludes time spent solved after a reopen.

## 14. Open items

- [U] What In Progress actually is (status versus category) and the configuration that exposes it.
- [U] The modification exceptions for closed tickets.
- [U] Whether group SLAs and standard SLAs interact in ways beyond one-each-per-ticket.
- [U] Arabic and RTL behavior anywhere in the agent workspace.
- [U] Numeric defaults for SLA policies beyond the 4-day and 28-day closing rules and the 15-second minimum target.
