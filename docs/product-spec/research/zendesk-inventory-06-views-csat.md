> EVIDENCE: Zendesk views and CSAT, docs only, not tested. Arabic and RTL survey labels unknown.

# Chunk 6 - Zendesk: views and CSAT (closing two named gaps)

Lane: learning-hub support and moderation mechanics. English only. All retrieval dates 2026-11-29.
Source type: official Zendesk help center documentation (support.zendesk.com). No account, no product access, nothing installed or tested.

Purpose: chunk 04 listed Zendesk views and CSAT as [U]. This chunk closes both, so the support-desk half of the design is not missing its list and feedback layers.

## 0. License check

License: Zendesk Customer Agreement (MSA) Section 6.1 quoted (https://www.zendesk.com/company/agreements-and-terms/master-subscription-agreement/, retrieved 2026-11-29): "Except as expressly provided in this Agreement, neither party grants the other any rights or interests to its intellectual property. Zendesk reserves and retains all right, title, and interest in the Services and the Documentation." Source availability: not verified. Treatment: ideas only, documented behavior only.

## 1. Source ledger

| #   | Title                                                             | URL                                                                                                                         | Plan badge                              | Used for                           |
| --- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ---------------------------------- |
| Z15 | Creating views to build customized lists of tickets               | https://support.zendesk.com/hc/en-us/articles/4408888828570-Creating-views-to-build-customized-lists-of-tickets             | Support: Team, Professional, Enterprise | view types, conditions, formatting |
| Z16 | Sending a CSAT survey to your customers                           | https://support.zendesk.com/hc/en-us/articles/7689997846554-Sending-a-CSAT-survey-to-your-customers                         | Support: Professional or Enterprise     | survey setup, scales, channels     |
| Z17 | Managing your CSAT survey, channels, and rules                    | https://support.zendesk.com/hc/en-us/articles/8054625864602-Managing-your-CSAT-survey-channels-and-rules                    | Support: Professional or Enterprise     | channel activation, rule timing    |
| Z18 | Customizing when your customer satisfaction (CSAT) survey is sent | https://support.zendesk.com/hc/en-us/articles/4408886194202-Customizing-when-your-customer-satisfaction-CSAT-survey-is-sent | Support: Professional or Enterprise     | timing, placeholders, targeting    |

Dedup against chunks I hold: chunk 02 covered ticket states, SLA metrics and badges; chunk 03 covered macros, rules, routing and help center. Neither covered views or CSAT. The satisfaction condition values below are new material and also refine the "satisfaction" idea mentioned nowhere earlier. Candidates only, unverified against any prior chunk file.

## 2. Views

### 2.1 What a view is

"A way to organize your tickets by grouping them into lists based on certain criteria", for example unsolved tickets assigned to you, new tickets needing triage, or pending tickets awaiting a response. Teams use views to enforce order ("address tickets in one view first and then others in a specific order") and to mirror a tiered support structure.

### 2.2 Types and limits

- Standard views ship with the account; most can be edited or deactivated, but "the Suspended tickets and Deleted tickets views cannot be edited or removed". They sit at the bottom of the list and "don't count towards the number of views displayed in the shared views lists".
- Shared views: admins can create views for all agents or for a specific group. "The first 100 shared views are accessible in the Views list."
- Personal views: agents create their own. "Their first 10 personal views are accessible in the Views list."
- Enterprise custom roles can be limited "to the previous default amount of views, which was 12 shared and 8 personal views".
- Access choices at creation: Any agent; Agents in specific groups; Only you.

### 2.3 Conditions

- Conditions use All or Any, with a Condition, Field operator, and Value per row, and a Preview button to test.
- A view "must have at least one of the following ticket properties in the Meet all of the following conditions section: Status, Status category, Type, Group, Assignee, Requester, Support type."
- Advice stated: "define views that look for what's there, rather than what's not there". Avoid checking several text fields, checking for a null value such as "Assignee is ( - )", broadly exclusionary conditions such as NOT, and description string checks. Tag conditions are preferred over word or string conditions, "but neither is ideal".
- Condition catalogue worth carrying: status category (New, Open, Pending, On-hold, Solved, Closed with stated meanings), ticket status and custom ticket status, brand, form, type (Question, Incident, Problem, Task), support type (AI agent or Agent), priority (Low, Normal, High, Urgent with range operators, for example "Priority is less than Urgent"), group values including "(current user's groups)" and "(assigned group)", assignee values including "(current user)" so one view serves every agent, requester values including "(assignee)", resolution type (Automated or Assisted), organization, tags, description, channel, integration account, received-at address, satisfaction, satisfaction reason, hours-since conditions, custom fields, privacy, skills, CCs, followers, ticket sharing, and "Requester: Language".
- Hours-since conditions include "Hours since last SLA breach" and "Hours until next SLA breach", plus per-status-category and per-custom-status variants. Limits stated: "You can specify only whole hours, not days or fractional hours. The hours value must be at least zero." With multiple schedules, "views based on business hours use your default schedule". These conditions are "not available when you use the option Tickets can meet any of these conditions".
- Custom field exclusions: "The following field types aren't available as view conditions: Multi-line, Numeric, Decimal, Credit Card, Regex." A custom checkbox field needs an associated tag or it will not appear as a condition.
- Satisfaction values usable as a condition: "Unoffered", "Offered", "Bad", "Bad with comment", "Good", "Good with comment".

### 2.4 Formatting

- Up to 15 columns, drag to reorder. "Multi-select fields are not supported."
- Group by a ticket field, ascending or descending. Two stated quirks: grouping by Request date makes the Order by setting inapplicable, and grouping by a custom field orders tickets "alphabetically by the field's tag, not its name".
- Order by a ticket field, and "If the view includes more than one ticket associated the ticket field you selected, the ticket created date is used as the secondary sorting criteria."
- "Views do not include archived tickets."

### 2.5 Titles and organization

- "Use placeholders so titles are translated to the agent's language. For example, {{zd.all_unsolved_tickets}} for all unsolved tickets."
- Emojis can be pasted into titles to differentiate views.
- Views can be folded into folders in the Agent Workspace with the double colon syntax in the title.

### 2.6 When not to use a view

Stated directly: for trends or history "it's better to create a report", and for very large volumes of tickets "it's better to export the data".

## 3. CSAT

### 3.1 Availability and default state

Professional or Enterprise. Admin only. "By default, the CSAT survey is not active." Legacy CSAT must be deactivated, along with custom CSAT business rules, before the current CSAT can be activated, and "The updated CSAT uses a different placeholder than the legacy CSAT."

### 3.2 Survey shape

- Rating scale: 1-2 where "1 is bad and 2 is good"; 1-3 where "1-2 is bad and 3 is good"; 1-5 where "1-3 is bad and 4-5 is good".
- Scale type: numerical, emoji, or custom text, with a label per rating.
- Headline text.
- Optional open-ended question shown to users who submit a negative rating.
- Optional drop-down question shown to negative raters, with add, remove, and reorder for options.

### 3.3 Channels and timing

- Channels are email and messaging. "You can send a CSAT survey for email and messaging tickets, but not for legacy live chat."
- Email: sent "one day after the ticket is set to solved" (the rule article states 24 hours and that "the user has 28 days to respond").
- Web, mobile, and social messaging: "the survey is presented in the messaging interface immediately after the ticket is set to solved."
- The survey is not sent until at least one channel is activated, and activating a channel "turns on the associated business rule".
- Deactivating a channel "removes the channel and the accompanying business rules that send the survey, but leaves the CSAT survey itself intact". Turning the survey off entirely "removes the CSAT survey and deactivates all channels".

### 3.4 Rules and placeholders

- The email automation "sends the CSAT survey 24 hours after the ticket is solved" and can be edited or replaced with your own rule using `{{satisfaction.survey_section}}` and `{{satisfaction.survey_url}}`.
- The messaging trigger presents the survey "when a ticket created through the Web Widget, mobile SDK, or social channel is set to solved".
- `{{satisfaction.rating_section}}` can be placed into an existing solved-notification trigger instead of sending a separate survey email, after deactivating the CSAT automation.
- Targeting: conditions such as user or organization tags can exclude a subset, for example never sending to users tagged "partner".
- Two documented hazards: "Using satisfaction rating placeholders outside of business rules can result in users other than the requester submitting satisfaction scores", and adding a "Set the Ticket > Satisfaction value to Offered" action to the messaging trigger before editing it after activation "will prevent the CSAT survey from being sent".

## 4. i18n, Arabic, RTL

Observed: view titles support translation placeholders so the same view title renders in each agent's language; views can filter on "Requester: Language"; CSAT scale labels and headlines are admin-entered text with no documented translation mechanism on the retrieved pages; one article is served under locale paths (Portuguese variant found in search). Not observed: Arabic locale coverage, RTL layout for the views table or the messaging survey card, or bidirectional handling of mixed-direction scale labels. Arabic and RTL: [U].

## 5. Proposed place in our app (design only)

Design only, nothing implemented or tested.

### 5.1 Saved views for the support desk

- Staff can save a list of requests with a title, description, access (everyone, a team, just me), conditions, columns, grouping, and ordering.
- Every view must anchor on at least one indexed field (state, state category, type, team, assignee, requester, support type). This is the source's rule and it prevents unindexed scans.
- Conditions are inclusive by default; the editor warns when a condition checks for a null, uses a negation as the main filter, or scans free text.
- "(current user)" style dynamic values, so one shared view serves every staff member.
- Up to 15 columns, no multi-select columns, and a documented rule that grouping by a date field ignores the ordering setting.
- Archived requests never appear in views.
- View titles are translation keys, not English strings, so the same view reads correctly in Arabic and English.
- Views are for working; anything about trends links to a report instead.

### 5.2 CSAT for solved requests

- One survey, sent after solve: for email-like channels after 24 hours, for in-app messaging immediately on solve.
- Scale choice limited to 1-2 or 1-5, with a documented meaning for what counts as good and bad, because the source fixes those mappings and a custom mapping would break the score.
- Optional follow-up question shown only to negative raters, either free text or a short reason list.
- A satisfaction state on the request with the source's vocabulary: unoffered, offered, bad, bad with comment, good, good with comment. That vocabulary is what makes "has the survey gone out" and "what did they say" answerable without a join to a survey table.
- A documented guard: rating placeholders only work inside rules, or the wrong person can submit a score.

### 5.3 Data model additions

- `saved_views`: id, title_key, description, owner_id, audience (all, team, me), conditions_json, columns_json, group_by, order_by, position.
- `view_members`: view_id, team_id.
- `csat_surveys`: id, question_text, scale_min, scale_max, scale_type, labels_json, active.
- `csat_channels`: survey_id, channel, active, rule_id.
- `csat_responses`: request_id, survey_id, rating, is_negative, comment, reason_option_id, submitted_by, submitted_at.
- Request field `satisfaction` with the six values above.

### 5.4 API

- `GET /staff/views`, `POST /staff/views`, `POST /staff/views/{id}/preview` returning matched request ids and a count.
- `POST /staff/views/reorder`.
- `GET /csat/survey`, `PATCH /csat/survey`, `POST /csat/channels/{channel}/activate`.
- `POST /requests/{id}/csat` accepting rating, optional comment, optional reason, rejecting submissions from anyone but the requester.

## 6. Unexecuted acceptance criteria

None run.

1. A view without one of the anchor fields cannot be saved.
2. A shared view using a current-user assignee condition shows each staff member their own requests.
3. Grouping by a date field disables the ordering setting, and the UI says so.
4. A request archived is absent from every view.
5. A view title renders in Arabic for an Arabic-locale staff member from the same saved record.
6. The CSAT survey does not send until a channel is active.
7. An email survey goes out 24 hours after solve and not on a closed request.
8. An in-app survey appears immediately when the request is solved.
9. A negative rating offers the follow-up question; a positive rating does not.
10. A non-requester cannot submit a satisfaction score through any API path.

## 7. Open items

- [U] Whether CSAT question text and labels can be translated per locale, or only entered in one language.
- [U] The full list of satisfaction reason options and whether they are configurable per account.
- [U] Whether the 28-day response window is configurable.
- [U] Arabic and RTL behavior for the views table and the in-app survey card.
