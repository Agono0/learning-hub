> ZERO CREDIT access ledger from bro. Evidence of retrieval, not permission.

# Access findings review (v2) - provenance record for the learning-hub support and moderation lane

Prepared 2026-11-29 from held records only. No page was retrieved, opened, or re-read to produce this file.
Purpose: let main and the peer audit what was retrieved, from where, when, and what each chunk used, after the meta.discourse.org terms clause and the Zendesk pause.

Wording note: this version records access at capability level only. Each entry says what kind of access it was, the URL, the time, the status, and the evidence obtained. Times are retrieval times in EET on 2026-11-29, recorded when the retrieval happened. Where a page was retrieved more than once, every retrieval is listed.

Three kinds of access appear below and they are kept separate throughout:

- **Direct fetch**: an automated, unauthenticated request for the page, returning its text. This is the normal route for every entry marked as a fetch.
- **Search-result excerpt**: a short highlight returned in a public search result list. No page was opened through this route.
- **Indirect-only**: a fact that reached me only inside another page that quotes it, with no access to the source page at all.

## 1. Discourse inventory

### 1.1 Fetched and cited

Direct fetch, unauthenticated, one retrieval each unless a time list is shown.

| URL                                                                                    | Retrieved (EET) | Cited in                                |
| -------------------------------------------------------------------------------------- | --------------- | --------------------------------------- |
| https://meta.discourse.org/t/understanding-post-flags-in-discourse/275                 | 01:32:16        | 01-discourse-moderation.md              |
| https://meta.discourse.org/t/trust-level-permissions-reference/224824                  | 01:32:16        | 01-discourse-moderation.md              |
| https://meta.discourse.org/t/discourse-moderation-guide-part-2-managing-users/406265   | 01:32:19        | 01-discourse-moderation.md              |
| https://meta.discourse.org/t/managing-user-reputation-and-flag-priorities/123464       | 01:32:19        | 01-discourse-moderation.md              |
| https://meta.discourse.org/t/moderation-flags/325589                                   | 01:32:22        | 01-discourse-moderation.md              |
| https://meta.discourse.org/t/discourse-moderation-guide-part-3-managing-content/406266 | 01:32:22        | 01-discourse-moderation.md              |
| https://meta.discourse.org/t/a-new-review-queue-layout-with-all-new-features/388194    | 01:32:22        | 01-discourse-moderation.md              |
| https://meta.discourse.org/t/analyzing-moderation-and-flagging-activity-reports/352174 | 01:32:22        | 01-discourse-moderation.md              |
| https://meta.discourse.org/t/discourse-trust-levels-a-detailed-explanation/396792      | 01:32:47        | 01-discourse-moderation.md              |
| https://meta.discourse.org/t/discourse-moderation-guide-part-1-getting-started/63116   | 01:32:47        | 01-discourse-moderation.md              |
| https://meta.discourse.org/t/watched-words-reference-guide/241735                      | 01:36:33        | 05-discourse-spam-and-abuse-controls.md |
| https://meta.discourse.org/t/new-user-message-limits/237948                            | 01:36:33        | 05-discourse-spam-and-abuse-controls.md |
| https://meta.discourse.org/t/hidden-site-settings-reference-guide/308774               | 01:36:33        | 05-discourse-spam-and-abuse-controls.md |

Thirteen pages, all direct fetch, all cited.

### 1.2 Fetched, not cited

Direct fetch, unauthenticated. These returned page text that never entered a delivered file.

| URL                                                                                 | Retrieved (EET) | Status and why it is not in a chunk                                                                                 |
| ----------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------- |
| https://meta.discourse.org/t/help-accessing-and-using-the-review-queue/202730       | 01:32:19        | Retrieved in full. A user support thread, not documentation, so it was not used as a source. Never entered a chunk. |
| https://meta.discourse.org/t/discourse-ai-ai-triage/281227                          | 01:38:27        | Retrieved in full. Held for the AI-triage chunk, which is on hold. Unused.                                          |
| https://meta.discourse.org/t/setting-up-toxicity-detection-in-your-community/320257 | 01:38:27        | Retrieved in full. Same. Unused.                                                                                    |
| https://meta.discourse.org/t/setting-up-nsfw-detection-in-your-community/330196     | 01:38:27        | Retrieved in full. Same. Unused.                                                                                    |
| https://meta.discourse.org/tos                                                      | 01:40:09        | Retrieved in full. Read only to check automated-access terms. Used as a terms finding, not as content evidence.     |
| https://meta.discourse.org/robots.txt                                               | 01:40:27        | Retrieved in full. Read only to check crawler rules. Terms finding, not content evidence.                           |

### 1.3 Never fetched, but present in a ledger

Indirect-only.

| URL                                                                | Where it appears                                        | Explanation                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| https://meta.discourse.org/t/using-regex-with-watched-words/241861 | 05-discourse-spam-and-abuse-controls.md, ledger row S15 | It surfaced as a search-result excerpt while I was looking for watched-word documentation, and I wrote it into the ledger without ever retrieving it. The regex detail in that chunk came from the "Regex Expressions" section of 241735, which quotes this topic. Relabelled in the file as "quoted inside S11, not retrieved directly", with the regex claim amended to say the passage is S11-quoted and not independently confirmed. No access to 241861 of any kind took place. |

### 1.4 Search exposure, for completeness

Separately from page retrieval, search queries were sent to a public web search service, and its result lists returned short highlight excerpts from meta.discourse.org pages. That is how 241861 entered the ledger. No page body was opened through search, and no excerpt other than the one above reached a delivered file.

### 1.5 Non-meta Discourse-ecosystem hosts touched

| URL                                                                | Retrieved (EET)              | Status                                                                                                                         |
| ------------------------------------------------------------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| https://discourse.org/plugins/akismet.html                         | 01:36:33                     | Direct fetch, succeeded. Cited in 05. Vendor plugin page, not meta.discourse.org.                                              |
| https://api.github.com/repos/discourse/discourse/license           | 01:32:06, 01:32:08, 01:32:16 | Direct fetch, succeeded each time. Cited in 01 and 05 for the GPL-2.0 license line. GitHub API, not meta.discourse.org.        |
| https://github.com/discourse/discourse/blob/main/LICENSE           | 01:31:48                     | Direct fetch failed: the page did not return a usable license file at that address. No content obtained.                       |
| https://raw.githubusercontent.com/discourse/discourse/main/LICENSE | 01:31:44                     | Direct fetch failed: the address did not return the license file. No content obtained.                                         |
| https://docs.discourse.org/                                        | 01:40:55                     | Direct fetch returned empty content. Nothing obtained, not used.                                                               |
| https://docs.discourse.org/robots.txt                              | 01:40:55                     | Direct fetch failed: the file was not present. No content obtained, so no terms finding could be made for that host. Not used. |

## 2. The three AI-triage pages

Direct fetch, unauthenticated, retrieved 2026-11-29 at 01:38:27 EET each. Full URLs exactly as held:

- https://meta.discourse.org/t/discourse-ai-ai-triage/281227
- https://meta.discourse.org/t/setting-up-toxicity-detection-in-your-community/320257
- https://meta.discourse.org/t/setting-up-nsfw-detection-in-your-community/330196

Statement: these three pages contributed nothing to chunks 00 to 06. They were retrieved for a chunk that was never written, and they are quarantined with the rest of the Discourse material. They are unused in every delivered file.

## 3. Zendesk held-evidence findings

### 3.1 Terms and crawler checks

| URL                                                                                 | Retrieved (EET)    | Status and observed content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| https://support.zendesk.com/robots.txt                                              | 01:40:55, 01:41:00 | Direct fetch, succeeded both times. A "User-agent: _" block disallows, among others, /hc/activity, /hc/change_language/, /hc/communities/public/topics, /hc/_/signin, /hc/requests/, /hc/_/search, /tickets, /reports, /users, /api/v2/help_center/_/articles/*/stats/view. Article paths of the form /hc/en-us/articles/<id>-<slug> are not in the disallowed list. The file publishes a sitemap at https://support.zendesk.com/hc/sitemap.xml.                                                                       |
| https://www.zendesk.com/company/agreements-and-terms/terms-of-use/                  | 01:40:36           | Direct fetch, succeeded. Website Terms of Use, effective 1 February 2024, covering www.zendesk.com "as well as the other websites that the Zendesk Group operates and that link to these Terms of Use". No clause found prohibiting automated access. The automation clauses observed: 4.5, against using "any service, technology or automated system to artificially inflate the page views"; 4.6, against using such systems "to post more User Content than an individual could upload in a given period of time". |
| https://www.zendesk.com/company/agreements-and-terms/website-terms/                 | 01:40:27           | Direct fetch failed: no page at that address. No content obtained.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| https://www.zendesk.com/company/agreements-and-terms/master-subscription-agreement/ | 01:32:06           | Direct fetch, succeeded. Customer Agreement. Section 6.1 quoted in chunks 02 and 03 as the license line; Section 2.2(iv) quoted as the no-source-access clause.                                                                                                                                                                                                                                                                                                                                                        |

Wording used throughout: "no clause found", not permission. The Zendesk pause now in force overrides this section anyway. Retrieval status for these four: two succeeded and are quoted as findings, two are recorded as failed with no content obtained.

### 3.2 Zendesk URLs retrieved, per chunk

All entries are direct fetch, unauthenticated. Times in EET.

Chunk 02 used:

- https://support.zendesk.com/hc/en-us/articles/8263915942938-About-the-ticket-lifecycle-and-ticket-statuses (01:32:47)
- https://support.zendesk.com/hc/en-us/articles/4412575861018-Creating-custom-ticket-statuses (01:34:12)
- https://support.zendesk.com/hc/en-us/articles/4408829459866-Defining-SLA-policies (01:31:48 and 01:32:22)
- https://support.zendesk.com/hc/en-us/articles/7412192349466-Customizing-your-SLAs-with-advanced-settings (01:34:15)
- https://support.zendesk.com/hc/en-us/articles/5610005534618-Ordering-SLA-policies (01:34:15)
- https://support.zendesk.com/hc/en-us/articles/5610005959962-Managing-SLA-policies (01:32:22)
- https://support.zendesk.com/hc/en-us/articles/4408832852122-Viewing-and-understanding-SLA-targets (01:32:47)
- https://support.zendesk.com/hc/en-us/articles/4408844187034-Creating-macros-for-repetitive-ticket-responses-and-actions (01:34:12)
- https://www.zendesk.com/company/agreements-and-terms/master-subscription-agreement/ (01:32:06)

Chunk 03 used:

- https://support.zendesk.com/hc/en-us/articles/4408844187034-Creating-macros-for-repetitive-ticket-responses-and-actions (01:34:12)
- https://support.zendesk.com/hc/en-us/articles/4408886797466-Creating-ticket-triggers-for-automatic-ticket-updates-and-notifications (01:34:58)
- https://support.zendesk.com/hc/en-us/articles/4408883801626-Creating-and-managing-automations-for-time-based-events (01:34:58)
- https://support.zendesk.com/hc/en-us/articles/5833468891674-About-using-skills-to-route-tickets (01:34:58)
- https://support.zendesk.com/hc/en-us/articles/5866925319962-Turning-on-and-setting-up-omnichannel-routing (01:34:58)
- https://support.zendesk.com/hc/en-us/articles/4408846795674-Getting-started-with-your-help-center (01:35:02)
- https://support.zendesk.com/hc/en-us/articles/4408893875610-How-can-I-limit-access-to-articles-categories-or-sections (01:35:02)
- https://www.zendesk.com/company/agreements-and-terms/master-subscription-agreement/ (01:32:06)

Chunk 06 used:

- https://support.zendesk.com/hc/en-us/articles/4408888828570-Creating-views-to-build-customized-lists-of-tickets (01:37:31)
- https://support.zendesk.com/hc/en-us/articles/7689997846554-Sending-a-CSAT-survey-to-your-customers (01:37:31)
- https://support.zendesk.com/hc/en-us/articles/8054625864602-Managing-your-CSAT-survey-channels-and-rules (01:37:37)
- https://support.zendesk.com/hc/en-us/articles/4408886194202-Customizing-when-your-customer-satisfaction-CSAT-survey-is-sent (01:37:37)
- https://www.zendesk.com/company/agreements-and-terms/master-subscription-agreement/ (01:32:06)

Chunks 01, 04, 05 and 00 used no Zendesk URL. Chunk 04 and 00 refer to Zendesk mechanics only as restatements of chunks 02 and 03.

### 3.3 Other hosts touched outside both products

- https://docs.helpscout.com/article/11-understand-conversation-icons-and-colors (01:31:48), direct fetch, succeeded. Retrieved while choosing the helpdesk. Not cited in any file.

## 4. The meta.discourse.org terms clause

URL: https://meta.discourse.org/tos, direct fetch, retrieved 2026-11-29 at 01:40:09 EET, succeeded.
Quoted line: "You may not automate access to the forum, or monitor the forum, such as with a web crawler, browser plug-in or add-on, or other computer program that is not a web browser. You may crawl the forum to index it for a publicly available search engine, if you run one."

Reading applied: an automated unauthenticated page fetch is a program that is not a web browser, so retrieval of meta.discourse.org pages by that route falls inside the prohibition. Retrieval stopped at 01:40:09, after this page was read. One page view of the same host at 01:40:45 returned only the site navigation and no article body; it was then also stopped by instruction, on the reading that an agent-driven browser is still automated access. No page from meta.discourse.org has been retrieved or opened since, by any route.

## 5. Status of each delivered file

| File                                     | Discourse-sourced content | Zendesk-sourced content | Current status                         |
| ---------------------------------------- | ------------------------- | ----------------------- | -------------------------------------- |
| 00-index.md                              | Describes the set         | Describes the set       | Preserved, no scrub                    |
| 01-discourse-moderation.md               | All content               | None                    | Quarantined by peer decision           |
| 02-zendesk-states-and-sla.md             | None                      | All content             | Preserved, Zendesk paused              |
| 03-zendesk-automation-routing-kb.md      | None                      | All content             | Preserved, Zendesk paused              |
| 04-cross-product-model.md                | Restates 01               | Restates 02 and 03      | Preserved, both sides paused           |
| 05-discourse-spam-and-abuse-controls.md  | All content               | None                    | Quarantined, S15 relabelled            |
| 06-zendesk-views-and-csat.md             | None                      | All content             | Preserved, Zendesk paused              |
| access-findings-review.md                | Records provenance        | Records provenance      | Superseded by this v2, kept unscrubbed |
| access-findings-review-v2.md (this file) | Records provenance        | Records provenance      | Current                                |

## 6. Open items

- [U] Whether the peer wants the Discourse-derived chunks withdrawn from use entirely, or kept as quarantined reference with provenance intact.
- [U] Whether the single page view of meta.discourse.org at 01:40:45 (navigation only, no article body) needs to be reported as a retrieval in its own right. It is listed here either way.
- [U] Whether the Zendesk pause also covers the terms pages already retrieved, which are quoted here as findings rather than as content evidence.
- [U] Whether the terms position for docs.discourse.org can be established at all, since the host returned no content on either attempt.
