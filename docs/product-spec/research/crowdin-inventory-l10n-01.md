> EVIDENCE: Crowdin localization, docs only. Arabic spell-check does not mean terminology or part-of-speech support. ICU checks versus per-locale plural sets are open, a CLDR chunk follows.

# Localization contracts, chunk 01: Crowdin workflows

Research lane: localization contracts (Crowdin, Weblate, ICU MessageFormat, CLDR Arabic plural/number/date data, locale fallback, bidi/RTL). This chunk covers Crowdin only. Weblate, ICU and CLDR follow in later chunks.

- Retrieved: 2026-11-29 (all pages fetched this date).
- Method: official Crowdin documentation pages only, read as text. No account created, nothing installed, no purchase, no code copied, nothing tested. All behavior below is what the pages state, not observed behavior.
- Dedup: this is the first chunk I hold in this lane. I hold no earlier Crowdin, Weblate or CLDR chunk file, so no item here is claimed "new" against an earlier chunk. Treat every item as candidate until compared with whatever earlier chunk file you hold.
- [U] marks an unverified point: either the docs are silent, or the statement is about a language/plan the page did not name.

## 1. License check (done before reading docs)

**Crowdin (platform): proprietary SaaS, not open source.**

- URL: https://support.crowdin.com/terms/ (Terms of Service, "Last revised on September 24, 2026").
- Quoted line: "The Crowdin Services, Crowdin Materials, Crowdin trade names and trademarks, and any parts or elements thereof are solely and exclusively owned and operated by Supplier and its third party vendors and hosting partners."
- Consequence for this lane: platform behavior only; no source reading, no self-hosting assumption, no code reuse. Docs prose quoted in short lines as evidence, not reproduced.
- License of the documentation text itself: not stated on the pages read. [U] Treat docs text as all rights reserved and quote sparingly.
- Crowdin CLI and some apps are separate products with their own licenses; not checked here because this lane does not use them. [U]

**Not yet licensed in this chunk:** Weblate (GPLv3, confirmed, see chunk 02), ICU/CLDR (Unicode License V3, https://www.unicode.org/license.txt), W3C i18n guidance (W3C Software and Document license 2023, https://www.w3.org/copyright/software-license-2023/).

## 2. Project model: the two project types drive almost every other contract

Crowdin has two project types and the docs gate features on them explicitly. This is the first design constraint for us: a feature parity matrix has to name the project type.

| Capability                                                                                                | File-based                                                             | String-based                                                                                                                          |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub integration modes                                                                                  | Source and translation files, or Target file bundles                   | Target file bundles only ("exclusively operates in the Target file bundles mode")                                                     |
| Protected branches                                                                                        | Not available ("only available for string-based projects")             | Available                                                                                                                             |
| Branch cloning                                                                                            | Not available ("only available for string-based projects")             | Available                                                                                                                             |
| Branch merging                                                                                            | Not available ("only available for string-based projects")             | Available                                                                                                                             |
| Branch priority (Low/Normal/High)                                                                         | Available ("only available for file-based projects")                   | Not available                                                                                                                         |
| Duplicate-string mode                                                                                     | Configurable in Settings > Import > Source Strings (Regular or Strict) | "Show only within the same branch (strict — match identifiers (keys) & text) behavior is applied automatically and cannot be changed" |
| Import existing translations from repo                                                                    | Available                                                              | Not available                                                                                                                         |
| Sync translations to Crowdin from repo                                                                    | Available                                                              | Not available                                                                                                                         |
| Source: https://support.crowdin.com/version-management/ ; https://support.crowdin.com/github-integration/ |                                                                        |                                                                                                                                       |

**Proposed place in our app (design only):** a single `project.localization_model` enum (`file_based` / `string_based`) on the localization project record, and a capability resolver `GET /api/l10n/capabilities?project=` that returns the matrix above so the UI hides unsupported actions instead of failing at submit. Screens: "Localization project settings" shows model as read-only after creation, with a consequences list.

**Acceptance criteria (unexecuted):** (a) creating a project with `string_based` hides branch priority control and shows protected-branch toggle; (b) requesting a branch merge on a `file_based` project returns 409 with reason code `unsupported_for_project_type`; (c) capability payload matches the table for both types.

## 3. Translation memory (TM)

### 3.1 Unit and segment model

- A TM "stores translation units, which are segments of source text paired with their corresponding translations in different languages."
- A project TM is created automatically per project; by default every translation made in the project is added; the project setting can restrict it to approved translations only.
- Edge case: "Translations made between identical languages won't be added to TM (e.g., from the English source language to the English target language)."
- Segment record fields visible in the UI: Segment, Language, Usage count, Created, Last modified, Author.
- Unit view = one row per unit, one column per language; segment view = one row per segment.
- Filters: Created (All / Custom Range), Modified, Author, Languages, Usage (All / Used / Unused). Sort by language column (units view) or segment text (segments view), toggling ascending/descending.
- TMX export adds metadata attributes: `x-crowdin-metadata` (string identifier hash), `creationid`, `creationdate`, `changeid`, `changedate`, `usagecount`, `lastusagedate`.
- Import/export formats: TMX, XLSX, CSV. "The maximum file size is 200 MB." Owner and managers can download/upload.
- CSV/XLSX import auto-detects columns case-insensitively from header names; recommended header forms: language name ("Ukrainian"), Crowdin code ("uk"), locale ("uk-UA"), locale with underscore ("uk_UA"), ISO 639-1 ("uk"), ISO 639-2/T ("ukr"). Undetected columns stay "Not chosen". "Do not import the first row (header)" is auto-selected when all columns are detected.

### 3.2 Match calculation

Three match classes, stated verbatim in effect:

- Perfect Match: "TM segment's text and context completely match the source string".
- 100% Match: "TM segment's text matches the source string, but the context is different".
- Fuzzy Match: "99% and less".
  Fuzzy factors named: word order, punctuation, formatting tags, matches longer than the source string.
  HTML tags are neutralized before matching: matching runs on strings where HTML tags are replaced with placeholders "similar to the behavior in the Editor".

### 3.3 Suggestion ranking when several TM hits exist

Ordered, first decisive parameter wins: (1) relevance (match %), (2) whether auto-substitution improved it, (3) assigned TM priority, (4) primary vs dialect source language, (5) creation date (newer wins), (6) first among identical.

- "In rarer cases ... the system picks the first one among identical."

### 3.4 Auto-substitution

Substitutes non-translatable elements in the TM suggestion with the ones from the current source string. Element classes listed with examples: tags, HTML entities, line breaks, escape sequences (`\r\n`, `\r`, `\n`, `\t`, unicode, hex), non-escaped equivalents of those, placeholders (`%s` vs `%1$s`), numbers, letter case, special characters, URLs, ICU syntax (e.g. `{discountPercent, number, percent}`).

- For auto-translation, the docs say to set the minimum match ratio to 100% so that 100% matches plus "the ones improved to 100%" are included.
- Penalties can be applied to reduce a suggestion's shown percentage (e.g. penalize auto-substituted hits).
- Cost impact: Cost Estimate counts a match at the percentage it can be improved to (75% → 100% counts as 100%); Translation Cost report counts improved suggestions as regular TM suggestions.

### 3.5 TM sharing and assignment

- Sharing scope: All (every project you own, including future ones) or Selected. "Only the account owner can share a TM with all projects."
- Constraint: "If you want to share a TM between projects, the source language of both projects must match."
- Switching a shared TM to Selected keeps it only in the selected projects; if none selected, it stays only where it is the project default.
- Projects from other accounts that you manage appear greyed out and "All" does not include them.
- A TM that is a project default has its project checkbox selected and disabled; you must change the default before unassigning.

### 3.6 Deletion semantics (three distinct outcomes)

- Delete a translation unit from TM → the string's translation in the project is not deleted.
- Cancel translation activity for a string (Activity tab) → the translation is deleted, the TM unit is preserved.
- Delete a translation in the Editor → both the translation and the related TM unit are deleted.
- Deleting a whole TM removes it from the organization permanently (stated on the glossary page for glossaries; TM page states deletion of units/segments only). [U] for whole-TM permanence wording.

### 3.7 Re-import semantics

- Edit both source and translation offline, re-upload → "the locally modified translation unit will be treated as new upon re-upload, leaving the original translation unit unchanged."
- Edit only the translation offline, re-upload → "added as an alternative version segment to the existing translation unit".
- To keep only the modified version: download full TM, edit, clear TM content, re-upload.

### 3.8 Dialect languages

- "TM Suggestions for Dialects" (project option): shows primary-language TM suggestions for dialect targets in the Editor, e.g. Spanish suggestions for Spanish, Argentina, labelled "English -> Spanish".
- Exception: "this behavior does not apply to the Search TM functionality" — searching the primary language from a dialect target returns nothing.

**Proposed place in our app (design only):** `tm_unit(id, project_id, context_hash, source_lang)` and `tm_segment(id, unit_id, lang, text, state, author, created_at, updated_at, usage_count, last_used_at)`; `tm_source(source_id, project_id, priority, scope)` for All/Selected sharing; `tm_match_query(source_text, context, target_lang)` returns `{unit_id, segment_id, match_class, score, auto_substituted, penalties}`. Screens: "Studio > Memory" (units/segments toggle, filters as above), "Memory > import" with column-mapping dialog and 200 MB guard, "Memory > delete" with the three-outcome warning text. API: `GET /api/tm/suggest`, `POST /api/tm/units`, `POST /api/tm/import`, `GET /api/tm/export?format=tmx|csv|xlsx`.

**Acceptance criteria (unexecuted):** (1) identical source and target language never inserts a TM row; (2) a 100% text match with different context is labelled 100% and never Perfect; (3) tie on all five ranking parameters resolves to the older row deterministically (first among identical) and the API reports which parameter decided; (4) re-import of a translation-only edit creates an alternative segment, not a new unit; (5) import of a 201 MB file is rejected before upload starts.

## 4. Glossary and terminology

### 4.1 Data model: concept over terms

- Concept-level fields: Definition, Subject, Translatable (toggle), Note, URL, Figure.
- Term-level fields: Term, Language, Part of speech, Type, Status, Gender, Description (context), Note, URL.
- Enumerated values named in docs: Type = full form, acronym, abbreviation, phrase, variant; Status = preferred, admitted, not recommended (also "draft" and "obsolete" appear in filter/QA text); Gender = masculine, feminine, neuter.
- Import part-of-speech vocabulary (case-insensitive): adjective, adposition, adverb, auxiliary, coordinating conjunction, determiner, interjection, noun, numeral, particle, pronoun, proper noun, subordinating conjunction, verb, other.
- Part-of-speech auto-detection exists only for: English, French, Spanish, German, Norwegian, Polish, Swedish, Russian, Italian, Chinese. Arabic is not in that list, so Arabic terms need manual tagging.

### 4.2 Import/export contract

- Formats: TBX v2, TBX v3, CSV, XLSX. "The maximum file size is 100 MB."
- CSV/XLSX column naming convention for auto-detection: term details `{column-type} [{crowdin-language-code}]` (e.g. `Term [en]`, `Description [en]`, `Part of Speech [en]`); concept details `Concept {concept-details-type}` (e.g. `Concept Definition`, `Concept Subject`, `Concept Note`).
- Download options: full, or "Download filtered" (only concepts matching current filters/search).
- Browser quirk: downloaded TBX may arrive named `sample.tbx.xml`; must be renamed to `.tbx` before re-import.
- Deleting a glossary "will permanently remove the glossary and all its contained concepts and terms from the organization. This action cannot be undone."

### 4.3 Access control inside projects

- Glossary Access Settings per project: draft-only (translators/proofreaders may add draft terms; managers review and promote) or full access (same control as owner/managers).

### 4.4 In-editor behavior

- Terms render underlined; hover opens a card with sections Translations / Source / Concept, showing language, status, part of speech, type, gender, description, note, reference link; each translation has an Insert button; card closes on pointer-out or Esc.
- Create from Editor: select word or phrase → Create Term (Ctrl+G opens empty dialog). Selecting the whole source string pre-fills the translation from the string's final translation; "Suggest translations for N languages" adds draft terms from other languages' final translations (review before Create). If the selection already exists as a term, the dialog opens that concept; "Create new concept" forces a new one.
- Search matches term text, term description (context), concept definition, concept subject; refinement options Match case, Match whole phrase, Exact match.
- Filters: Languages, Last modified, Part of speech, Type, Status, Gender, Author.

**Proposed place in our app (design only):** `glossary_concept(id, glossary_id, definition, subject, translatable, note, url, figure_url)` + `glossary_term(id, concept_id, lang, text, pos, type, status, gender, description, note, url, author_id, draft)`; `glossary_project(glossary_id, project_id, is_default)`; `glossary_access(project_id, role, level)`. Screens: "Studio > Terminology" concept/term toggle view, "Term editor" two-pane dialog, "Terminology import" with the two column-name patterns, "Glossary access" per project. API: `GET /api/glossary/terms?project=&lang=&status=`, `POST /api/glossary/concepts`, `POST /api/glossary/import`.

**Acceptance criteria (unexecuted):** (1) a CSV with `Term [ar]` and `Concept Definition` columns maps without manual steps; (2) a draft term added by a translator is invisible as enforcement until promoted; (3) deleting a glossary removes all concepts and terms in one transaction and is unrecoverable in the UI; (4) Arabic part of speech is never auto-filled.

## 5. QA checks

### 5.1 Severity model

- Per check: Warning (translator sees issue + fix suggestions, can "Save Anyway"), Error (must resolve before saving), Off (does not run).
- Locked settings, stated: "Duplicate translation, FTL syntax, MDX syntax, and Unified placeholder mismatch are always enabled and always applied as an Error." "ICU syntax is always enabled, and you choose whether it's applied as an Error or a Warning." "Spelling mistakes, AI-powered check, and Outdated translation are always applied as a Warning, and you choose whether they're enabled."
- Editor enforcement: Errors block saving and navigation, and fire "even if you disabled the QA issues option in your personal Editor settings". Warnings block navigation unless resolved or Save Anyway; with the personal QA option off and auto-save on, warnings are bypassed.
- Approved translations keep their issues and stop being highlighted; review via Advanced Filter > QA Issues (Approved).
- Status values: OFF, IN PROGRESS, NO ISSUES, ISSUES FOUND.
- Autofix: per-issue Autofix icon; "Fix (N)" applies all available fixes.

### 5.2 Check catalogue with parameters

| Check                          | What it detects (as stated)                                                                               | Parameters / notes                                                                                                                                                                               |
| ------------------------------ | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Empty translation              | translation empty while source is not, or source empty while translation is not                           | none                                                                                                                                                                                             |
| Length issues                  | translation longer than the character limit set for the string                                            | per-string max length set in Sources > Strings                                                                                                                                                   |
| Tags mismatch                  | HTML tags differ, or their `id` attributes or CDATA sections differ                                       | none                                                                                                                                                                                             |
| Spaces mismatch                | leading/trailing spaces, newlines, repeated spaces, spaces around special characters, non-breaking spaces | none                                                                                                                                                                                             |
| Placeholders mismatch          | placeholders differ from source                                                                           | placeholder types configured in Settings > Placeholders                                                                                                                                          |
| Unified placeholder mismatch   | unified placeholders such as `[%s]` differ                                                                | always Error; only when Unify Placeholders is on                                                                                                                                                 |
| Punctuation mismatch           | punctuation marks differ, including spacing around them                                                   | follows target-language conventions: Greek `;` matches `?`, Chinese `。` matches `.`                                                                                                             |
| Character case mismatch        | case differs at string start or across several consecutive capitals                                       | none                                                                                                                                                                                             |
| Special characters mismatch    | brackets, quotes, markup entities, new paragraphs, currency signs                                         | none                                                                                                                                                                                             |
| "Incorrect translation" issues | translation has an open issue of type "Current translation is wrong"                                      | reported by project members                                                                                                                                                                      |
| Spelling mistakes              | words not in supported dictionaries                                                                       | language list includes Arabic and "Arabic, Saudi Arabia"; also flags grammar, punctuation, capitalization; explanations shown in target language; per-project Ignore list separate from Glossary |
| ICU syntax                     | breaks ICU message syntax, missing `other` plural form, or structure differs from source                  | always enabled; Error or Warning                                                                                                                                                                 |
| Consistent terminology         | glossary term not used, or a not-recommended/obsolete term used                                           | only for: English, German, Spanish, French, Italian, Dutch, Norwegian, Norwegian Bokmal, Polish, Russian, Swedish, Ukrainian, Japanese, Korean, Chinese Simplified, Turkish — Arabic is absent   |
| Duplicate translation          | duplicates an existing translation                                                                        | always Error                                                                                                                                                                                     |
| FTL syntax                     | breaks FTL syntax, adds/drops placeholders or references                                                  | always Error                                                                                                                                                                                     |
| Android syntax                 | placeholder tags not kept                                                                                 | Android strings only                                                                                                                                                                             |
| Numbers mismatch               | numbers differ or are missing                                                                             | reads target-language digits and grouping, e.g. `१२` matches `12`                                                                                                                                |
| AI-powered check               | translation fails the criteria in your AI prompt                                                          | prompt must be configured first                                                                                                                                                                  |
| Outdated translation           | translation predates a source change                                                                      | always Warning                                                                                                                                                                                   |
| MDX syntax                     | a line starts with `import` or `export`                                                                   | always Error                                                                                                                                                                                     |

### 5.3 Revalidation

- "Revalidate" re-runs Consistent terminology and AI-powered check on not-yet-approved translations and updates their issue statuses; approved translations keep the issues found at their last check.
- Available only when QA is enabled and at least one of those two categories is active; button disables during the run and a Cancel button appears.

### 5.4 Custom and external checks (organization level)

- Custom QA checks: synchronous JavaScript, sandboxed, "without access to network requests". Input object fields: `file.name`, `file.fullName` (path excluding branch), `file.branch`, `file.type`, `sourceLanguage`, `targetLanguage`, `context.context`, `context.maxLength`, `context.pluralForm`, `context.identifier`, `contentType`, `source`, `translation`.
- `contentType` values: `text/plain`, `application/vnd.crowdin.text+plural`, `application/vnd.crowdin.text+icu`.
- External QA checks: asynchronous, packaged as apps, may make network requests (AI QA, style-guide validation, render-to-measure).
- Both managed in Organization Settings > Custom QA checks; optional "Enable in all projects"; can be added from the Crowdin Store.

**Proposed place in our app (design only):** `qa_check(id, key, severity, enabled, locked_severity, scope)` seeded with the catalogue above; `qa_issue(id, translation_id, check_key, severity, span_start, span_end, message, autofix_json, state)`; `qa_run(id, project_id, scope, started_at, finished_at, counts_json)`; `qa_ignore_word(project_id, word)`. Screens: "Settings > QA" severity matrix with locked rows greyed out, "Editor QA banner" with per-issue autofix and Fix-all, "QA issues (approved)" filter, "Spellcheck ignore list". API: `PATCH /api/qa/checks/{key}`, `POST /api/qa/revalidate`, `POST /api/qa/ignore-words`.

**Acceptance criteria (unexecuted):** (1) setting ICU syntax to Warning still blocks save for a missing `other` branch when configured as Error; (2) attempting to turn Duplicate translation off returns 409 `locked_check`; (3) an approved translation with an issue appears under the approved-issues filter and not in the editor highlight; (4) revalidate never modifies issues on approved translations; (5) a custom check cannot perform network I/O (sandbox denies it).

## 6. Review states and roles

- String statuses (six): untranslated; partially translated ("if some of the plural forms are not translated"); translated; partially approved ("if some plural forms are not approved"); approved; hidden ("visible only for project managers and proofreaders").
- Marker set: labels, comments, comments with issues, screenshots, master string (opens duplicates list).
- Permissions: translators can edit their own translations "until they are approved"; proofreaders or higher "can edit any translation in their languages, including approved ones".
- Editing an approved translation: approval stays and is marked "changed after approval"; proofreader can click Remove next to the approval to require a new review.
- "High relevance suggestion" label: appears on TM suggestions with a Perfect Match (101%) that came from a previously approved translation.
- Auto-translated entries are marked on the author avatar (TM %, TM for Global TM, engine logo for MT/AI); tooltip notes it needs review until approved.
- Filters available: All / Untranslated First / Not Approved / Approved; Advanced Filter > Strings > Translation Status > Partially Translated (Plurals).

**Proposed place in our app (design only):** `translation.state` enum `untranslated | partial | translated | partial_approved | approved | hidden` plus a derived `needs_review` flag; `translation.approval(approved_by, approved_at, changed_after_approval)`; `translation.origin` enum `human | tm | mt | ai` with `origin_detail`. Screens: string list with the six status icons, "Review queue" defaulting to Not Approved + partial plurals, "Approval history" panel. API: `POST /api/translations/{id}/approve`, `DELETE /api/translations/{id}/approval`, `GET /api/strings?status=partial`.

**Acceptance criteria (unexecuted):** (1) a string with 6 Arabic plural forms where only `one` and `other` are translated shows `partial`, not `translated`; (2) a translator cannot edit another translator's approved string, a proofreader can; (3) editing an approved string sets `changed_after_approval` and keeps it approved; (4) hidden strings are invisible to translators in list, search and API.

## 7. Workflow steps (contract surface)

Workflow = "a sequence of steps that content in your project should go through". "unlimited workflow steps that can be connected either in parallel or subsequently". Templates can be assigned to several projects; "Editing a workflow after it's assigned to a project won't affect the original template."

Steps named, with the parameters the page gives:

1. Source Text Review — pre-translation review for terminology, formatting, grammar.
2. Custom Code — JavaScript rules to route strings into different workflow paths by condition.
3. Switch Source Language — translate via an intermediary language; export caveat: XLIFF from the language page uses the original source language, so export from the Editor at the step immediately after the switch.
4. TM Auto-Translation — "configurable TM match (from 40% to 100%) or a perfect match (101%)"; optional Auto-Substitution.
5. MT Auto-Translation — per-language engine selection (Google Translate/AutoML, Microsoft Translator, others).
6. AI Auto-Translation — per-language prompts; providers named: OpenAI, Google Gemini, Microsoft Azure OpenAI.
7. Translation — human; per-language assignment; translators see only their languages.
8. Translation by Vendor — vendor + languages + comment sent with content.
9. Translation by API Vendor — orders manual or automatic.
10. Crowdsourcing — public settings, branding, gamification, SSO, status images.
11. Proofreading — human; per-language assignment.
12. Proofreading by Vendor.
13. App-based Workflow Step — custom steps from the Crowdin Store (extra QA, AI proofreading, scheduling/delaying).

**Proposed place in our app (design only):** `workflow(id, org_id, name, description, is_template)` + `workflow_step(id, workflow_id, type, config_json, position)` + `workflow_edge(from_step, to_step, kind: sequential|parallel)` + `workflow_language_assignment(step_id, lang, assignee_id)`. Screens: "Workflow canvas" (drag steps, connect, parallel branches), "Step config drawer" per type, "Template gallery". API: `POST /api/workflows`, `POST /api/workflows/{id}/steps`, `POST /api/workflows/{id}/assign`.

**Acceptance criteria (unexecuted):** (1) a step graph with a cycle is rejected; (2) parallel branches both receive the same string and neither blocks the other's assignment; (3) editing a workflow instantiated from a template leaves the template unchanged; (4) TM auto-translation with threshold 40% fills strings and marks origin `tm` with the actual score.

## 8. Branches and continuous localization

- Branch = folder with special duplicate-string behavior; created via VCS integration, UI, API, or CLI (CLI can also create a branch during file upload).
- Protected branches (string-based only): when protection is on, these are not allowed: uploading new source content, deleting existing source content, adding translations or approvals directly. UI signals: blue note on upload "The uploading of files to protected branches is not allowed", disabled string actions with tooltip "Not available for protected branches", disabled editor inputs with tooltip "Not allowed for strings from protected branch". Workflow: clone protected branch (e.g. `dev` from `main`), do all work there, merge back.
- Merge (string-based only): summary page with counters for Deleted / Added / Changed / Conflicted strings; two-column comparison; per-string expand shows New Translations (green), Deleted Translations (red), Approvals label, vote rating, date added, context, max length, last-modified timestamp, "Open in Editor" link.
- Merge rules: "Selective Merging: You must manually select each change"; "No Implicit Merges: Only the strings you manually select ... will be merged"; Merge button "remains disabled until you select at least one change".
- Conflict rule, verbatim in effect: "If a string was updated in the target branch (for example, `main`) after the source branch was created, selecting it for merge will overwrite the newer version in the target branch with the older version from the source branch."
- Post-merge: optional "Delete {source_branch} branch after merge"; translations, approvals and votes from both branches are combined for selected strings.
- Delete branch: removes branch, its strings and their translations; "To restore a deleted branch, undo the deletion in the Activity tab."
- Duplicates: option "Show only within the same branch" hides duplicate strings between branches; only master strings need translating and duplicates inherit. File-based: choose Regular or Strict in Settings > Import > Source Strings. String-based: strict mode automatic, not configurable.
- Download: web UI puts all branches in one ZIP; CLI/API per branch — `crowdin download -b branch_name`; API uses Build Project Translation (`CrowdinTranslationCreateProjectBuildForm`), Check Project Build Status, Download Project Translations.
- Merging outside Crowdin: merge feature into master in VCS → sync master with Crowdin → delete the feature branch in Crowdin, so translations/approvals/votes stay with the master strings. "If you delete the Feature branch before synchronizing ... its strings are deleted along with their translations, approvals, and votes" — fix by undoing the deletion in the Activity tab, syncing, deleting again.
- Branch priority (file-based only): Low / Normal / High; branches sort by priority on the language page and in the Editor.

**Proposed place in our app (design only):** `branch(id, project_id, name, source_ref, protected, priority)`; `branch_merge(id, source_branch, target_branch, state, summary_json)`; `branch_merge_item(merge_id, string_id, change_kind, selected, conflict)`; `string.master_id` for duplicate inheritance. Screens: "Branches" table with protection lock, priority selector (file-based only), "Merge review" with the four counters and per-item checkboxes, "Conflict" inline warning. API: `POST /api/branches/{id}/merge/preview`, `POST /api/branches/{id}/merge`, `DELETE /api/branches/{id}`.

**Acceptance criteria (unexecuted):** (1) merging with zero selected items keeps the Merge button disabled server-side too (422 `nothing_selected`); (2) a string newer in target than source is flagged `conflicted` and the UI shows the overwrite warning before selection; (3) deleting a branch then restoring from activity returns strings with their translations; (4) protected branch rejects direct translation POST with 409; (5) priority control absent for string-based projects.

## 9. VCS/GitHub integration contract (continuous localization)

- Modes: "Source and translation files mode" (sync both ways) and "Target file bundles mode" (push generated translation files only; sources not pulled). In bundles mode, a source language can be added as a target language to get updated sources pushed.
- Output branch: "All translated and approved files (or target file bundles) are automatically merged into the `l10n` branch of the GitHub repository."
- Service branches: per localized branch, Crowdin creates an additional service branch; default prefix `l10n_`, configurable. "We don't commit directly to the master branch so that you can verify translations first." Recommend deleting the `l10n_` branch after merging the PR; Crowdin recreates it when new translations are ready.
- Sync schedule: "The synchronization is processed every hour automatically"; interval configurable; can be cleared to pause pushes. "Not depending on the synchronization settings, the source files' changes on the repo will still be synced with Crowdin continuously."
- Import existing translations: one-time after connect (default) or always; both clearable; extra options "Allow target translation to match source" and "Approve added translations". Warning: manual "Sync Translations to Crowdin" can "override unapproved translations currently in the project".
- Push Sources: off by default; enable to push source edits made in Crowdin back to the repo.
- Auto-sync new branches: wildcard pattern field (`*`, `?`, `[set]`, `\`), e.g. `*feature` matches branches ending with "feature". Missing config file yields red "Not Ready. Check the configuration".
- Default config filename `crowdin.yml`; must sit at repo root of each synced branch; credentials must not be in its header.
- Permissions: after setup, "the settings can be updated only by the project member who configured it"; others see `Integration was configured by {Full Name} ({username})`.
- Manual sync: "Sync Now" (all) or per-branch "Sync branch".
- CI behavior: "VCS integrations in Crowdin use API to commit files but not Git, each file is committed separately"; `[ci skip]` added to commit messages by default; mitigations: `export_languages`, custom sync interval, squash on merge.
- Placeholders for translated paths: `%original_file_name%`, `%original_path%`, `%file_extension%`, `%file_name%`, `%language%`, `%two_letters_code%`, `%three_letters_code%`, `%locale%`, `%locale_with_underscore%`, `%android_code%`, `%osx_code%`, `%osx_locale%`.
- Parameters only editable in the file, not online: `preserve_hierarchy`, `dest`, `type`, `update_option`, `commit_message`, `append_commit_message`, `export_languages`.
- Spreadsheet scheme constants: `identifier`, `source_phrase`, `source_or_translation`, `translation`, `context`, `max_length`, `labels`, `none`; example `identifier,source_phrase,context,fr,de,it,uk`; options Multilingual file, Import first line as a header.
- XML options: Translate Content, Translate Attributes, Content Segmentation (upload handled by "an experimental machine learning technology" when enabled), Translatable Elements (array of XPaths such as `/path/to/node` or `/path/to/attribute[@attr]`).
- IP allowlisting required for private/self-hosted VCS integrations.

**Proposed place in our app (design only):** `vcs_integration(id, project_id, provider, mode, repo, config_file, sync_interval_min, import_mode, push_sources, branch_patterns, service_prefix, configured_by)`; `vcs_sync_run(id, integration_id, branch, started_at, result, commits_json)`. Screens: "Integrations > GitHub" card with mode badge, "Branch configuration" dialog (load config / build config with pattern preview), "Sync status" list with per-branch Sync Now. API: `POST /api/vcs/{id}/sync`, `GET /api/vcs/{id}/status`, `PUT /api/vcs/{id}` (rejects non-configurer with 403 `not_configurer`).

**Acceptance criteria (unexecuted):** (1) string-based project cannot select "source and translation files" mode; (2) a new branch matching `*feature` appears in the project within one sync cycle; (3) clearing the sync schedule stops pushes but still ingests source changes; (4) a member who did not configure the integration gets 403 on update; (5) generated commit messages contain `[ci skip]` unless overridden.

## 10. ICU MessageFormat support inside Crowdin

- Supported argument types, as listed: number, date, time, select, plural (the page also documents selectordinal).
- "using double curly braces (e.g., `{{variable}}`) is not supported and will cause syntax errors."
- Plural short tags: zero, one (singular), two (dual), few (paucal), many ("also used for fractions if they have a separate class"), other ("required—general plural form—also used if the language only has a single form").
- Plural forms follow CLDR: "Crowdin works with plural forms according to the CLDR Language Plural Rules"; "Chinese has one plural form, English has two plural forms, and other languages may have up to six plural forms."
- "Copy Source" in the Editor pastes the source with "the number of plural categories right for the current target language" — i.e. the tool inserts the target-language category set.
- Nested plurals supported (plural inside plural), with `#` referring to the innermost plural's value.
- selectordinal: maps the value to ordinal categories (one/two/few/other in the example).
- select: "the ICU standard requires that you always include an `other` clause."
- number: ICU Number Skeletons supported, e.g. `{price, number, ::currency/USD}`.
- date/time styles: short, medium, long, full.
- Syntax error detection shows a notice with a suggested fix; external verification via the Online ICU Message Editor.
- QA coupling: the ICU syntax QA check flags "is missing the `other` plural form, or uses a different structure than the source string" — so a translation that legitimately needs different categories (e.g. Arabic 6 vs English 2) can still be flagged if its structure diverges from source. [U] Whether the check tolerates added categories like `zero/two/few/many` for Arabic is not stated; treat as a real risk to test in a sandbox later.

**Proposed place in our app (design only):** `message(id, key, icu_source, context, max_length)`; `message_translation(id, message_id, lang, icu_text, plural_categories_json, state)`; parser service `POST /api/icu/parse` returning AST + errors + detected categories; `GET /api/icu/categories?lang=ar` from CLDR data (chunk 03). Screens: "Message editor" with per-category fields generated from the target language, argument chips that cannot be edited, live preview with sample values. API: `POST /api/messages/{id}/translations` validates against source argument set.

**Acceptance criteria (unexecuted):** (1) `{{name}}` is rejected at save with a syntax error; (2) selecting Arabic as target offers six plural categories and blocks save when `other` is empty; (3) a translation adding `zero` and `two` to an English two-category source does not lose arguments and is not falsely flagged as structure mismatch (verify against real tool later); (4) nested plural renders the innermost `#` value.

## 11. Arabic / RTL / i18n as observed on Crowdin pages

- Arabic is a supported spell-check language, listed as "Arabic" and "Arabic, Saudi Arabia". Observed: https://support.crowdin.com/project-settings/qa-checks/
- Arabic is absent from the Consistent terminology QA language list (16 languages named). Observed on the same page. Practical effect: glossary enforcement for Arabic is not provided by that check.
- Arabic is absent from part-of-speech auto-detection (10 languages named). Observed: https://support.crowdin.com/glossary/
- Plural handling is CLDR-driven, and the docs say languages may have "up to six plural forms" without naming Arabic. Arabic's six categories are a CLDR fact, verified in the CLDR chunk, not a Crowdin statement. [U] for Crowdin's exact Arabic category set.
- RTL guidance in the Editor: translate after clicking under the source text (Alt+C), "Leave variables, tags, etc., unchanged in the translation, even if they look wrong. They will be in the right positions in the exported file." For bidirectional strings (e.g. with placeholders), the docs recommend the Unicode Table app to insert RTL/LTR marks. Observed: https://support.crowdin.com/online-editor/
- Locale/format fields are Crowdin codes, ISO 639-1/2, and locale with hyphen or underscore; `%locale%`, `%locale_with_underscore%`, `%android_code%`, `%osx_code%`, `%osx_locale%` for path building. Observed: https://support.crowdin.com/configuring-vcs-integrations-online/
- No page read states an Arabic-specific UI direction setting, Arabic-Indic digit policy, or Hijri calendar support. Unknown. [U]

## 12. Cross-cutting edge cases worth designing for now

1. Project-type gating is not cosmetic: three major capabilities (protect/clone/merge vs priority) split across the two types, and GitHub integration collapses to one mode for string-based. Any "branch" feature we build must decide which model it follows.
2. Merge overwrite hazard: selecting a conflicted string silently replaces a newer target version with an older source version. A confirmation step with a diff is required, not optional.
3. Branch deletion is destructive and only recoverable through an activity log.
4. TM import re-upload semantics differ by which side was edited (new unit vs alternative segment) — an importer that ignores this duplicates content.
5. Identical-language translations are never stored; our TM writer needs the same guard or it will store self-translations.
6. Glossary sharing requires identical source language across projects; our sharing UI must validate before save.
7. Arabic sits outside two language-gated QA features (consistent terminology, POS detection), so Arabic glossary enforcement needs a custom rule path.
8. ICU structure-mismatch QA may fight legitimate category differences between English (2) and Arabic (6). Needs a verified rule before we rely on it.
9. Sync cadence is hourly by default and source changes stream continuously even when translation pushes are paused — two independent clocks, not one.
10. Per-file commits from the integration can trigger N builds; `[ci skip]` and `export_languages` are the documented mitigations.

## 13. Open questions for the next pass

- Whether Crowdin's ICU check accepts target languages with more categories than the source (Arabic 6 vs English 2). Needs sandbox observation, not docs. [U]
- Whole-TM deletion permanence wording. [U]
- Crowdin docs content license. [U]
- Whether the "up to six plural forms" line intends Arabic, Welsh (6) or both. [U]

## 14. Sources (all retrieved 2026-11-29)

- https://support.crowdin.com/terms/ — Terms of Service, last revised 2026-09-24 (license check).
- https://support.crowdin.com/translation-memory/ — TM model, matches, auto-substitution, ranking, sharing, import/export, dialects.
- https://support.crowdin.com/glossary/ — concepts/terms, fields, formats, access, in-editor behavior.
- https://support.crowdin.com/project-settings/qa-checks/ — check catalogue, severities, language lists, spell checker, indicators.
- https://support.crowdin.com/enterprise/custom-qa-checks/ — custom/external checks, `crowdin` object fields, contentType values.
- https://support.crowdin.com/enterprise/workflows/ — workflow steps and parameters.
- https://support.crowdin.com/version-management/ — branches, protection, cloning, merging, duplicates, download, outside-Crowdin merges.
- https://support.crowdin.com/github-integration/ — modes, l10n branch, sync schedule, import options, patterns, CI notes.
- https://support.crowdin.com/configuring-vcs-integrations-online/ — placeholders, spreadsheet scheme, XML options, file-only parameters.
- https://support.crowdin.com/online-editor/ — string statuses, QA enforcement, approvals, RTL guidance, plural forms.
- https://support.crowdin.com/icu-message-syntax/ — argument types, plural tags, nesting, selectordinal, number skeletons, date styles.
