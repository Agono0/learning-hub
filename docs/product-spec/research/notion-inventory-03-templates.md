# Notion research — Chunk 3: Templates (database templates, duplication, Marketplace)

Docs-only feature research for the Learning Hub feature spec. No repo, branch or PR touched. No Notion source code copied.

**Sources observed:** 2026-11-29. **Primary sources:** Notion Help and the Notion developer docs; exact URLs in §11.
**Tags:** **[SV]** source-verified, **[DC]** dated claim, **[INF]** inferred design idea (proposal only), **[UNK]** unknown (listed in §10).
**Checkboxes** are proposed acceptance tests. None was executed against Notion.

### Overlap notes

- Chunk 2 covers the deprecated template **block** and page duplication mechanics; this chunk covers templates as a first-class concept: per-database page templates, repeating templates, template application through the API, public-page duplication, and the Marketplace.
- Chunk 1 covers the database schema that templates write into; template-specific property behavior (relation caveat) is repeated here because it changes what a template may safely contain.

---

## 1. Area map

```
Templates
├── Four surfaces
│   ├── Workspace page templates (duplicate a page)
│   ├── Database templates (per data source, optional default)
│   ├── Template button block (deprecated creation, 2023-03-27)
│   └── Marketplace templates (free/paid, duplicable, sometimes restricted)
├── Database templates
│   ├── Create / edit / duplicate / delete
│   ├── Template defines properties + body content
│   ├── Scope: one database only, unlimited count
│   ├── Relation-property caveat
│   └── Default template
├── Repeating templates
│   ├── Cadence (daily / weekly / monthly / yearly), interval, start date, time
│   └── Nesting rules (no daily parent, max three levels)
├── Applying templates
│   ├── UI: template menu on New, page-level template picker
│   ├── API: template[type] none | default | template_id
│   ├── Async application, created_by = bot, timezone for @now/@today
│   ├── Applying to an existing page (append vs erase_content)
│   └── Webhooks: page.created, page.content_updated
├── Duplication of public pages
│   ├── Duplicate into a chosen workspace, lands in Private
│   ├── Duplicate-as-template can be disabled by the publisher
│   └── No-access blocks in duplicates
└── Marketplace
    ├── Discovery (categories, search, ratings, add counts, update recency)
    ├── Purchase (USD, card only, 14-day refund, refund deletes copies and edits)
    ├── Added list, reviews, contact creator
    ├── Creator restrictions on moving templates between workspaces
    ├── Localization (AI translation, block-size cap, untranslated pieces)
    └── Curation criteria for featured placement
```

---

## 2. What "template" means in Notion

**[SV]** The word covers four different mechanisms, and they behave differently:

| Surface                 | What it does                                                                              | Where it lives                                                                                                      |
| ----------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Workspace page template | A page you duplicate whenever you need a fresh copy                                       | Anywhere in the workspace; Notion's own recommendation is to keep an empty master in the sidebar and `Duplicate` it |
| Database template       | A page-shaped blueprint bound to one data source, pre-filling properties and body content | Inside a specific database; selectable from the `New` dropdown                                                      |
| Template button         | A block that copies its children into the current page                                    | A page; creation through the API deprecated 2023-03-27 **[DC]**                                                     |
| Marketplace template    | A published, duplicable page (free or paid)                                               | Notion Marketplace, added into a workspace                                                                          |

**Testable detail**

- A database template is only available in the database where it was created; it does not propagate to other databases.
- There is no limit on the number of database templates per database ("You can make as many as you want").
- Workspace page templates have no system support at all; they are a convention built on duplication.

**Data-model hint (proposal)**
Model a template as a page-like entity with a `template_of` link to its container (data source) plus an `is_default` flag. That single shape covers database templates, default selection, API listing and duplication into a new page, without a separate template document type.

**Acceptance checks (proposed tests)**

- [ ] A template created in database A is not offered in database B.
- [ ] Deleting a template leaves pages already created from it intact.
- [ ] A workspace page template (a plain page duplicated by the user) requires no special system support.

---

## 3. Database templates (UI)

### 3.1 Creating and editing

**[SV]** Create from the dropdown arrow next to `New` → `+ New template`. While editing, a bar across the top shows which database the template belongs to. The page title becomes the template's name. In the template you can:

- Set properties (e.g. `Priority = P1`, `Product Manager = Fig`) that every new page will inherit.
- Add body content of any kind, including images, embeds and sub-pages; it appears identically on each page created from the template.

**Documented caveat:** do not fill in a relation property inside a template unless every page created from it should relate to the same existing page(s).

**Edit / duplicate / delete:** the same `•••` menu next to a template offers `Edit`, `Duplicate` and `Delete`.

**Acceptance checks (proposed tests)**

- [ ] A property set in the template appears pre-filled on every page created from it.
- [ ] Body content (including sub-pages and embeds) is reproduced on each created page.
- [ ] Editing a template after pages exist does not retroactively change those pages.
- [ ] A template with a filled relation property links every new page to that same target, and the UI warns about this.

### 3.2 Using a template

**[SV]** Two entry points: the gray template menu inside a newly created empty page, or the dropdown next to the blue `New` button. After creation, the page is fully editable and the template link does not constrain it.

**Acceptance checks (proposed tests)**

- [ ] Creating a page from a template yields a normal page with no ongoing link to the template.
- [ ] Creating a page through the plain `New` button applies the default template when one exists (whether it does is **[UNK-27]**; assert whichever behavior is implemented, consistently).
- [ ] A page created from a template can be moved, shared and edited like any other page.

### 3.3 Default template

**[SV]** The app lets you designate one template as the data source's "default" (documented in the API guide). The API can then apply `template[type] = "default"`, and the List data source templates response marks it with `is_default: true`.

**Acceptance checks (proposed tests)**

- [ ] Exactly one template can be default at a time; setting a new default clears the previous one.
- [ ] Creating a page with `default` when no default exists returns a validation error naming the cause.
- [ ] The template list marks the default unambiguously.

### 3.4 Repeating templates

**[SV]** A template can be scheduled to create copies automatically:

- Open the dropdown next to `New` (or `+`), find the template, `•••` → `Repeat`.
- Cadence: daily, weekly, monthly, or yearly, with an interval (every N weeks/months/years), a start date, and a time of day.

**Nesting rules**

- A template cannot be nested inside a template that recurs **daily**; weekly, monthly and yearly parents are allowed.
- Maximum three levels of nesting per database template.

**Testable detail**

- Recurring template creation is a page creation, so it counts toward block limits and can trigger database automations only in the ways a normal creation would — **[UNK-20]** whether a recurring template's page creation fires `Page added` automations; Notion documents that automations cannot be triggered by other automations and that a "recurring template automation will not trigger a database automation", which suggests it does not.

**Data-model hint (proposal)**

```
template { id, data_source_id, name, is_default,
           body: block tree, property_defaults: map,
           repeat: null | {cadence, interval, start_date, time, timezone},
           parent_template_id: null | id, depth: 1..3 }
```

Keep the repeat schedule on the template, not as a separate job record, so editing the template updates future copies and one delete cancels the schedule.

**Acceptance checks (proposed tests)**

- [ ] A weekly repeating template creates exactly one page per interval at the configured time.
- [ ] Nesting a template inside a daily-recurring template is refused with an explanatory error.
- [ ] A fourth nesting level is refused.
- [ ] Deleting a repeating template stops future copies and leaves existing pages.
- [ ] Changing the cadence reschedules future copies without duplicating the next one.

---

## 4. Applying templates through the API

### 4.1 Listing templates

**[SV]** `GET /v1/data_sources/{data_source_id}/templates` returns up to 100 templates per page with `id`, `name`, `is_default`, `has_more` and `next_cursor`. Query parameters: `name` (case-insensitive substring filter), `page_size` (1-100), `start_cursor`.

Templates are also regular pages, so a template ID can be taken from its URL.

**Acceptance checks (proposed tests)**

- [ ] Listing returns `is_default: true` on exactly the default template, if any.
- [ ] The `name` filter is case-insensitive and matches substrings.
- [ ] Pagination returns every template exactly once across pages.
- [ ] A template ID copied from a page URL is accepted with or without dashes.

### 4.2 Creating a page with a template

**[SV]** `POST /v1/pages` accepts a `template` object:

| `template[type]`    | `template[template_id]` | `template[timezone]` | Behavior                                                                  |
| ------------------- | ----------------------- | -------------------- | ------------------------------------------------------------------------- |
| `none` (or omitted) | n/a                     | n/a                  | No template; supplied `children` and `properties` apply immediately       |
| `default`           | n/a                     | optional             | Applies the data source's default template; `children` cannot be supplied |
| `template_id`       | the template's ID       | optional             | Applies that exact template; `children` cannot be supplied                |

**Behavioral details**

- The request returns immediately with a **blank page** (aside from initial properties such as the title). The template is applied in the background.
- Placeholder values (e.g. "current time when duplicating template") are populated during application, the same way the app does it.
- The API bot user is recorded as `created by`, not a person.
- `@now` / `@today` resolve against a timezone: by default the associated user's timezone for public connections and personal access tokens, and **UTC** for internal connections; `template[timezone]` overrides with an IANA name.
- `template_id` may point at any page in the same workspace that the bot can access, not only a designated template. Using a page from a different data source is not recommended because the schema may not match and properties may fail to merge.

**Validation errors (HTTP 400 `validation_error`)**

- Invalid template ID (must be a UUID like a page ID).
- The connection lacks access to the template; connecting to the data source's parent database normally covers all its templates, but this can be checked per template under its Connections menu.
- Applying `default` when no default template exists, or when `parent` does not point at the right `data_source_id`.

**Acceptance checks (proposed tests)**

- [ ] Creating with `template[type] = default` returns a page object immediately and populates content asynchronously.
- [ ] Supplying `children` together with a template is rejected.
- [ ] The created page records the bot as creator.
- [ ] `@today` resolves in the connection's timezone and honors an explicit `template[timezone]`.
- [ ] Applying `default` with no default template returns `validation_error` that names the missing default.
- [ ] A template ID from another workspace or an inaccessible template is refused.

### 4.3 Applying a template to an existing page

**[SV]** `PATCH /v1/pages/{page_id}` also accepts `template` with `type` `default` or `template_id`, plus `template[timezone]`.

- By default the template's content is **appended** to existing page content.
- `erase_content: true` makes the template replace existing content entirely; the docs call this destructive and irreversible through the API.

**Acceptance checks (proposed tests)**

- [ ] Applying a template to an existing page appends content by default.
- [ ] `erase_content: true` replaces content and the previous content is not recoverable through the API.
- [ ] Applying a template twice appends twice rather than deduplicating (state the behavior explicitly and test it).

### 4.4 Confirming completion

**[SV]** Because application is asynchronous and returns a blank page, the documented completion protocol is:

1. Register a webhook for `page.created` and `page.content_updated`.
2. `page.created` usually arrives within seconds while the page is still blank.
3. `page.content_updated` arrives when the template finishes; content updates are aggregated, so it typically arrives about a minute after application starts, longer for complex templates.
4. On `page.created`, read block children: if populated, treat the page as ready; if blank, wait for `page.content_updated`.
5. Ignore later events for pages already processed.
6. Set a timeout. There is no template-failure webhook and no public job-status endpoint.

**Failure modes to design around**

- For workspaces under the Free block limit, the page creation and the background template job check the limit separately: the job can stop and leave a blank or partially populated page after a successful create request.
- If the concurrent duplication cap is hit, the new page may be found in trash while still unchanged.
- Never automatically reapply a template to a partially populated page; copied content can duplicate.

**Data-model hint (proposal)**
Model template application as a job with states (`queued`, `applying`, `applied`, `failed`, `blocked_by_limit`) and expose it on the page itself. Without a state, clients are forced into polling heuristics that duplicate content.

**Acceptance checks (proposed tests)**

- [ ] A `page.created` event for a blank page leads the client to wait rather than reapply.
- [ ] A `page.content_updated` event marks the page ready exactly once.
- [ ] A blocked template job is observable through a job state or an explicit failure, not silence.
- [ ] A timeout produces a reportable error and no automatic reapplication.
- [ ] A partially populated page is never duplicated by a retry.

### 4.5 MCP parity

**[SV]** Notion MCP supports the same capability: templates appear in a database fetch for each data source, `notion-create-pages` accepts a `template_id`, and `notion-update-page` supports an `apply_template` command.

**Acceptance checks (proposed tests)**

- [ ] An agent creating a page through MCP with a `template_id` gets the same pre-populated result as the REST path.
- [ ] Applying a template through `apply_template` on an existing page follows the same append semantics.

---

## 5. Placeholders and template-time values

**[SV]** Template application resolves placeholders at duplication time, not at authoring time: the API guide describes placeholder values such as "current time when duplicating template" being populated during application, and the button FAQ says an `@today`-style mention can be configured to insert either a fixed date or the date at duplication.

**Testable detail**

- Timezone resolution order: explicit `template[timezone]` → connection's user timezone (public/personal) → UTC (internal).
- `created by` on the new page is the duplicating identity (the bot for API calls, the person in the UI).

**Acceptance checks (proposed tests)**

- [ ] A date placeholder resolves to the application time, not the template's creation time.
- [ ] Changing the timezone parameter changes the resolved date/time accordingly, including across a day boundary.
- [ ] A fixed-date placeholder is not rewritten at duplication.
- [ ] `created by` reflects the duplicating identity in both UI and API paths.

---

## 6. Duplicating public pages

**[SV]** Any public page can be duplicated into a workspace:

1. Log in on the web, open the public page, click `Duplicate`.
2. Choose the destination workspace.
3. The copy lands in that workspace's `Private` section, including all sub-pages.
4. It is fully editable, like any page.

**Caveats**

- Duplicated pages may contain blocks labelled `No access` — typically blocks not intended to be duplicated; they can be deleted.
- A publisher can disable duplication: `Share → Publish → Site customization → Header →` toggle off `Duplicate as template` → `Publish changes`.

**Acceptance checks (proposed tests)**

- [ ] Duplicating a public page copies its sub-page tree into the destination's Private section.
- [ ] With `Duplicate as template` off, the duplicate control is absent or blocked for visitors.
- [ ] Blocks the duplicating user cannot access appear as `No access` placeholders rather than being silently dropped or leaked.
- [ ] The duplicate is fully editable and independent of the original.

---

## 7. Marketplace

### 7.1 Discovery and listing

**[SV]** Marketplace is reachable from the sidebar. It shows recommendations by use case and popularity, categories (`Work`, `Life`, `School`), and search.

Each listing shows: what the template includes and what it is for, the creator, user reviews and overall rating, add count, update recency, categories, and the Notion features used.

**Acceptance checks (proposed tests)**

- [ ] Search and category filters return only matching listings.
- [ ] Each listing displays creator, rating, add count, last-updated date and feature list.
- [ ] Add count increments when a template is added.

### 7.2 Adding and buying

**[SV]** Free templates: `Add`. Paid: `Buy for {price}`.

**Purchase constraints [DC]**

- Must be logged in on desktop or web.
- USD only.
- Credit card only.
- Marketplace purchases cannot be exempted from sales tax.
- One coupon per purchase; coupons may expire.
- Buyer must accept terms plus the 14-day return policy.
- Creator may request the buyer's email for a mailing list, with opt-out.
- If the creator sells through a third party, the buyer is directed there and the purchase is outside Marketplace rules.

**Post-purchase**

- Success messages confirm the purchase and that the template is ready.
- If payment fails, the template cannot be duplicated.
- Once added, the template can be duplicated multiple times within that workspace, but the creator may block moving it to another workspace or copying blocks into another workspace.

**Plan and structure caveats**

- Free-plan users can use or turn off automations in a duplicated template but cannot edit them or create new ones.
- A template containing a form should be set up fresh so responses go to the new owner, not the original creator.
- `No access` blocks may appear and can be deleted.

**Acceptance checks (proposed tests)**

- [ ] A failed payment leaves no duplicate in the workspace.
- [ ] A paid template can be duplicated repeatedly within the purchasing workspace.
- [ ] When the creator blocks cross-workspace moves, moving or copying blocks to another workspace is refused with an explanation.
- [ ] A duplicated template's automations are usable but not editable on a Free plan.
- [ ] A duplicated form template does not route responses to the original creator.

### 7.3 Managing added templates

**[SV]** `Marketplace → Added` lists templates added or bought **directly on Marketplace** (not third-party purchases), with who added them, amount paid, and date. Actions: `Leave a review` (subject to content guidelines), `Contact creator`, `Request refund`.

**Refunds [DC]**

- Window: 14 days from purchase; Notion may decline abusive patterns; local mandatory refund rules are honored.
- No partial refunds.
- A processed refund removes **all** copies of the template in the workspace, all copied sections (pages, databases, buttons, blocks), and **all edits and additions made to the template**, including pages created inside it.
- The option is only visible to the purchaser.
- A pending refund can be cancelled.

**Acceptance checks (proposed tests)**

- [ ] The `Added` list excludes third-party purchases.
- [ ] Only the purchaser sees `Request refund`.
- [ ] A refund removes copies, copied sections, and user additions inside the template.
- [ ] A refund request can be cancelled before it is processed.
- [ ] Reviews can be left once per added template and are subject to moderation.

### 7.4 Localization

**[SV]** Creators can publish translated versions of a listing with Notion AI:

- A localized version shares the original's link and slug; visitors see the version matching their language settings.
- Translation scope is either the listing only, or listing plus template contents.
- Limitations: only templates with total block size under **20,000**; automations, buttons and custom AI block instructions are **not** translated; the feature requires a plan that includes Notion AI.
- Translations must be reviewed before publishing; a template may be rejected if not fully localized.

**Acceptance checks (proposed tests)**

- [ ] A localized listing resolves to the same slug and serves the viewer's language.
- [ ] A template above the block-size cap cannot be localized.
- [ ] Automations, buttons and AI instructions survive translation unchanged.
- [ ] A partially localized template is flagged rather than published silently.

### 7.5 Featured placement

**[SV]** Curation criteria, as published: value (delivers on its promise, competitive in category, specific enough), build quality (uses real Notion features, has example data and instructions), popularity (visits and duplications), price fairness, novelty, visual design, thumbnail quality, and seasonality. Featured slots and creator badges refresh weekly to monthly per language; only new submissions are considered each refresh.

**Acceptance checks (proposed tests)**

- [ ] Featured placement is recomputed per language, not globally.
- [ ] A listing's featured state is observable and can expire.
- [ ] Only submissions made since the last refresh are considered for the next one.

---

## 8. Limits summary (templates)

| Limit                                       | Value                              | Source                       |
| ------------------------------------------- | ---------------------------------- | ---------------------------- |
| Templates per database                      | unlimited                          | database templates help      |
| Nesting depth per database template         | 3 levels                           | database templates help      |
| Daily-recurring parent with nested template | not allowed                        | database templates help      |
| Templates listed per API page               | 100 (`page_size` 1-100)            | list templates reference     |
| Concurrent template duplication             | capped (count not published)       | template API guide           |
| Localizable template size                   | under 20,000 blocks                | localization help            |
| Refund window                               | 14 days                            | Marketplace help             |
| Form template reuse                         | must be recreated to own responses | Marketplace help, forms help |

---

## 9. Inferred design ideas (proposal, not Notion behavior)

All **[INF]**.

1. **Template = page blueprint bound to a collection.** One entity shape (body tree + property defaults + optional default flag) covers per-database templates, defaults and duplication. Avoid a separate "template document" type.
2. **Async application with an explicit job state.** A create call that returns a blank page and fills it later needs a state machine and an observable status, or every client invents a fragile poll loop.
3. **Refuse ambiguous children.** Notion rejects `children` when a template is supplied. That is the right call: it makes "template wins" unambiguous instead of merging two sources of content silently.
4. **Duplicate-time placeholders, explicit timezone.** Any date, user or "now" value in a template must resolve at instantiation with a declared timezone, and fixed values must stay fixed. This is the difference between a reusable lesson template and one that silently says "September 3".
5. **Append by default, erase only on request.** Applying a template to existing content appends; replacement is a separate destructive flag. This keeps an accidental re-apply from destroying a learner's work.
6. **Relation fields in templates are a trap.** A relation filled in a template points every new instance at the same target. Either forbid it, or make the semantics explicit in the UI ("every page will link to X").
7. **Recurring templates as schedules, not jobs.** Store the cadence on the template, cap nesting, and refuse a daily parent with nested templates — the combinatorial explosion is real.
8. **Marketplace economics are part of the feature.** Price in one currency, one coupon, a fixed refund window, and refunds that remove copies and user additions. Whatever policy is chosen, it has to be stated before purchase and enforced by the system, not by support.
9. **Creator-controlled portability.** Allowing a creator to block moving a template to another workspace is a licensing control; if the Learning Hub ever shares templates between accounts, decide this up front.
10. **Localization is content, not chrome.** Translating the listing is easy; translating the template body is the real work, and some artifacts (automations, buttons, AI instructions) will not translate. Plan for partial localization and say so.

---

## 10. Unknowns

- **[UNK-20]** Whether a repeating template's page creation fires `Page added` database automations (the docs say a recurring template automation does not trigger a database automation).
- **[UNK-21]** The concurrent template duplication cap value and its user-visible error.
- **[UNK-22]** Whether a template can be marked default through the API or only in the app (the API reads `is_default` but no endpoint to set it was found).
- **[UNK-23]** Whether template application copies comments, backlinks or synced-block references into the new page.
- **[UNK-24]** How a template handles properties that exist in the template's page but not in the destination schema (documented only as "properties may fail to merge").
- **[UNK-25]** Whether recurring template copies are created in the workspace's timezone or the template author's.
- **[UNK-26]** Whether `erase_content` is recoverable through page version history even though the docs call it irreversible in the API.
- **[UNK-27]** Whether the plain `New` button applies the default template automatically. The API guide documents that a default can be designated and applied with `template[type] = default`; the help pages describe picking a template from the menu but do not say `New` applies the default on its own.

---

## 11. Sources (observed 2026-11-29)

Notion Help:

- `https://www.notion.com/help/start-with-a-template`
- `https://www.notion.com/help/database-templates`
- `https://www.notion.com/help/finding-templates-on-marketplace`
- `https://www.notion.com/help/getting-featured-in-the-template-gallery`
- `https://www.notion.com/help/template-gallery-guidelines-and-terms`
- `https://www.notion.com/help/template-localization-on-marketplace`
- `https://www.notion.com/help/duplicate-public-pages`
- `https://www.notion.com/help/public-pages-and-web-publishing`
- `https://www.notion.com/help/forms` (form-template caveat)

Notion developer docs:

- `https://developers.notion.com/guides/data-apis/creating-pages-from-templates`
- `https://developers.notion.com/reference/list-data-source-templates`
- `https://developers.notion.com/reference/post-page`
- `https://developers.notion.com/reference/patch-page`
- `https://developers.notion.com/reference/webhooks-events-delivery`
- `https://developers.notion.com/guides/connections-and-tokens/oauth-integrations/preparing-for-users`

Not read for this chunk (deferred, not blocked): the full Marketplace terms page body, creator-profile and payout documentation, and the exact concurrent-duplication cap.
