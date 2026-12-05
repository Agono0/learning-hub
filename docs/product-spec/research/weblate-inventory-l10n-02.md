> EVIDENCE: Weblate localization. GPL, docs only, ideas only, unpinned latest docs. Pair with Crowdin for i18n entries.

# Localization contracts, chunk 02: Weblate workflows

Research lane: localization contracts. This chunk covers Weblate only (Crowdin was chunk 01; ICU/CLDR follow).

- Retrieved: 2026-11-29 (all pages fetched this date).
- Method: official Weblate documentation (docs.weblate.org, latest) read as text. No Weblate instance touched, nothing installed, no account, no code read or copied, nothing tested.
- Dedup: I hold chunk 01 (Crowdin) only. Nothing here is claimed distinct from any earlier Weblate chunk I do not hold; treat every item as candidate until compared with that file.
- [U] marks an unverified point.

## 1. License check (done before reading docs)

**Weblate: GPLv3 (GNU General Public License v3 or later). GPL rule applies: docs only, ideas only, no source reading, no code reuse.**

- URL: https://docs.weblate.org/en/latest/contributing/license.md
- Quoted line: "This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version."
- Same page adds: "Some Weblate modules use MIT or ISC licenses. Please check the respective repositories for the actual license."
- Consequence for this lane: no Weblate source code is read, quoted or adapted. Only documented behavior is described, in my own words, with short quoted lines as evidence. Any implementation we build must be independent code from the documented behavior, not a port.

## 2. Object model (what the docs assume)

- Hierarchy: workspace → project → component (a VCS repo + file mask) → translation (one language) → unit (string).
- A component = "a grouping of something for translation. You enter a VCS repository location and file mask for which files you want translated".
- Glossary is not a separate subsystem: "Glossaries are regular translation components with special behavior." One project can have several; an empty glossary is auto-created with each project; glossaries are shared across the project's components and optionally "Share in projects".
- Settings inheritance: workspace → project → category → component, plus per-language overrides. Precedence for review/suggestion settings: "1. Project-language customization 2. Language customization 3. The project/component settings".
- Translation flags are the extension point: "Workspace, project, component, and translation flags are merged." Many checks and behaviors are enabled by a flag, not a UI toggle.

**Proposed place in our app (design only):** mirror the four-level inheritance with an explicit resolver (`setting_resolve(project, component, lang, key)` returning value + source level), because every other feature (reviews, suggestions, checks) depends on it. Screens: "Project settings > Workflow" and "Language settings > Customize workflow for this language" showing effective values with their origin. Data: `setting_override(scope_type, scope_id, lang, key, value)`. API: `GET /api/settings/effective?component=&lang=`.

**Acceptance criteria (unexecuted):** (1) a per-language override of Enable reviews is impossible unless project reviews are on; (2) disabling reviews per language with the approved-only commit policy makes that language's unapproved strings committable; (3) effective-settings response names the level each value came from.

## 3. Translation memory

### 3.1 Sources of memory entries

Built-in TM consists of: manually imported memory, automatically stored translations from Weblate (per configured scopes), and automatically imported past translations. Applied via: accepting suggestions in the "Automatic suggestions" tab, "Automatic translation" from the Operations menu, or the Automatic translation add-on.

### 3.2 Scopes (privacy model)

Five scopes, each a separate visibility boundary:

- Imported (via `import_memory`): "available to all users and projects".
- Per-user: all that user's translations; default for new users is adjusted by the Autoclean setting (disabled by default when autoclean is on).
- Per-project: available only inside that project; "Entries attributed to an existing restricted component are only available to users who can access that component", including via download and REST API; unattributed legacy entries use project access rules.
- Workspace: shared across projects in a workspace; must be enabled in workspace settings and in each project's workflow settings; restricted-component entries stay restricted.
- Shared: global pool. Turning contribution off "stops previously contributed automatic entries from being used as shared suggestions". Contributing is "an explicit publication action. Project access control does not restrict the contributed source strings, translations, or project and component origin. This also applies to Private and Custom projects. Authenticated users can enumerate the shared pool using the memory API without knowing a source string in advance." Restricted components never contribute new entries; on Hosted Weblate a project with restricted components cannot enable shared TM and a component cannot be restricted while its project uses shared TM.

### 3.3 Scoring contract

- "An active translation memory entry whose source text matches the string exactly scores 100%, whatever its context."
- If context also matches (including both having none): "100% · Context match", preferred over other exact matches.
- "A context you cannot see, such as that of a shared entry from another project, does not count as a match."
- Partial matches score lower when the entry's context differs from the string's.
- Status: active vs pending (added 5.13). "Pending entries are included in suggestions, but with a quality penalty applied. Depending on the configured score threshold, the penalty can exclude even exact matches." File imports are stored as active.

### 3.4 Autoclean (5.13)

- On: when a translation becomes active, older auto-created entries are replaced. With reviews on, "cleanup happens when the translation is approved"; without reviews, at the translated state.
- Removal key: same source string, component, context, source/target pair; "removes matching non-file entries ... including entries with a different target text", across personal, project and shared scopes; the current translation is then stored again as active.
- File-imported entries are never autocleaned; different-context entries are kept.

### 3.5 Import limits and mechanics

- Formats: TMX, JSON, XLIFF, PO, CSV; source/target languages must be selected for XLIFF/PO/CSV when the file does not carry them.
- `TRANSLATION_MAX_SIZE` enforced before parsing; at most `TRANSLATION_MAX_UNITS` entries per file; "JSON entries are counted before schema validation. For TMX, both translation units and source-target pairs count toward the limit, including repeated or empty entries and multiple target languages. Limit failures are rejected before any entries are written. Accepted imports write database changes in batches of 1,000 entries."
- Web uploads also satisfy `TRANSLATION_UPLOAD_MAX_SIZE` and share the per-user `RATELIMIT_UPLOAD_ATTEMPTS` budget; superusers exempt; CLI `import_memory` enforces the same limits without HTTP rate limiting.
- Management commands: `dump_memory` (JSON export), `import_memory` (TMX/JSON), `cleanup_memory` (remove pending entries).

### 3.6 Retention on component removal

- Removing a component keeps its auto-created entries by default. Because the component access rule disappears, retained restricted entries "can make retained entries visible to other members of its project or workspace".
- Opt-in deletion: "Delete translation memory created from this component"; REST accepts `delete_memory` boolean for component/category removal; personal and uploaded entries always preserved. Deletion matches attributed entries and legacy entries by current path; "does not infer paths used before a component or category rename or move".

### 3.7 Rebuild

- Project TM view can rebuild the whole project or a single component: auto-generated entries for that scope are deleted and repopulated from current translations in the background; file-imported entries preserved.

**Proposed place in our app (design only):** `tm_entry(id, scope_type, scope_id, source_lang, target_lang, source_text, target_text, context, origin, status, created_by, component_id)`; `tm_score(entry, query)` returning `{score, context_match, pending_penalty}`; `tm_import_job(id, scope, file_hash, units_count, state)`. Screens: "Memory" with scope tabs (Personal / Project / Workspace / Shared / Uploaded), per-entry origin and status badges, "Rebuild" action with background progress, "Remove component" dialog with the delete-memory checkbox and a warning that restricted entries may otherwise become visible. API: `POST /api/tm/import`, `GET /api/tm/search?q=&scope=&lang=`, `POST /api/tm/rebuild`.

**Acceptance criteria (unexecuted):** (1) an exact-text entry with different context scores 100% but is never labelled Context match; (2) a pending entry below the configured threshold never appears in automatic translation; (3) TMX with 2 target languages counts each pair against `TRANSLATION_MAX_UNITS` and is rejected atomically when over; (4) deleting a restricted component without the delete flag keeps entries visible per the remaining scope, and the dialog says so; (5) rebuild leaves file-imported entries untouched.

## 4. Glossary

### 4.1 Matching algorithm (as stated)

- Source glossary language stores the terms searched for in source strings; each target glossary language stores the preferred term, forbidden term, or untranslatable entry for that language.
- "Terms from the glossary containing words from the currently translated source string are displayed in the sidebar."
- "glossary entries need to exist in the target glossary language to be shown while translating that target language. A source-language-only glossary can still store definitions and context, but it will not provide target-language matches".
- Glossary matching is not a quality check unless enabled: "The glossary terms are not used in quality checks unless you enable that."

### 4.2 Entry types and flags

| Type                   | Mechanism                         | Behavior                                                                                                                                         |
| ---------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Regular glossary term  | normal unit                       | preferred translation / explanation                                                                                                              |
| Terminology            | `terminology` flag on source term | Weblate keeps an entry for the term in every glossary language; recreates missing ones on next sync; "ongoing state, not just a one-time action" |
| Untranslatable         | `read-only` flag                  | term stays unchanged; "Mark as untranslatable for all languages" moves the flag to the source                                                    |
| Forbidden translations | `forbidden` flag                  | translation not to be used; language-specific                                                                                                    |
| Variants               | variants grouping                 | alternative wording / abbreviation shown with the term                                                                                           |

- Terminology requires "Add glossary terminology" permission; needs Manage strings enabled to synchronize; removing the flag "does not remove or otherwise revert entries that were already created".
- Glossary quality check ("Does not follow glossary", id `check_glossary`) must be turned on with the `check-glossary` flag, and the docs give three cautions: "It does exact string matching, the glossary is expected to contain terms in all variants"; "Checking each string against glossary is expensive, it will slow down any operation in Weblate which involves running checks like importing strings or translating"; it also feeds Untranslatable into the Unchanged translation check.

### 4.3 Language synchronization

- "Glossary components follow the languages used by the regular components in the same project." Adding a language to a regular component adds the missing glossary language.
- Language filter on the glossary reduces managed files but then "Weblate has no glossary entries to show for filtered-out target languages".
- Stale glossary languages are cleaned only for Weblate-managed glossaries, only when no regular component uses the language, and only when the glossary translation has no translated terms.

### 4.4 Restricted components

- "Restricted components are not used as glossaries." Their terms are not shown, not used in glossary checks, not synchronized as terminology, not sent to services; a diagnostic appears when both are set.

### 4.5 Export to translation services (5.3)

Before sending to a service: duplicate source entries skipped for services requiring unique source terms (LLM services may receive duplicates with explanations), control characters and leading/trailing whitespace stripped, forbidden translations skipped. "Many services store glossaries server-side and enforce limit on the number of saved glossaries. Weblate always deletes the oldest glossary if it runs out of space."

**Proposed place in our app (design only):** reuse the term model from chunk 01 (`glossary_concept` / `glossary_term`) but add `term.flags` (terminology, read_only, forbidden) and `term.variant_of`. Screens: "Glossary sidebar" in the editor with matched terms and their type; "Term tools" menu with mark-untranslatable / mark-forbidden / mark-terminology. Data: `glossary_language_sync(project_id, lang, state)`. API: `POST /api/glossary/terms/{id}/flags`.

**Acceptance criteria (unexecuted):** (1) a term marked terminology is auto-created in a newly added target language and recreated after deletion while the flag stays; (2) a forbidden term is excluded from service export; (3) a restricted component cannot be flagged as a glossary (validation error names the conflict); (4) the glossary check is off by default and turning it on shows the performance warning.

## 5. Checks and fixups

### 5.1 Architecture

- Three trigger classes: always enabled (can be ignored with `ignore-*` flag), enabled by flag (`check-glossary`, `max-length`, `icu-message-format`, `max-size`), and file-format auto-enable (e.g. ARB and Format.JS JSON auto-enable the ICU check).
- Ignore per string: `ignore-<check-id>` flag.
- Enforced checks: "The enforced checks cannot be dismissed and mark string as Needs editing." Setting is inheritable; "When a new enforced check is inherited, existing failing translations are reverted to the Needs editing state in the background." "Turning on check enforcing doesn't enable it automatically."
- Fixups (automatic, applied before checks): trailing ellipsis replacer, zero-width space removal, control characters removal, Devanagari danda, punctuation spacing, unsafe HTML cleanup, trailing/leading whitespace fixer.

### 5.2 ICU MessageFormat check (id `icu_message_format`, added 4.9)

- "Syntax errors and/or placeholder mismatches in ICU MessageFormat strings." Scope: translated strings. Auto-enabled for ARB and Format.JS JSON; otherwise flag `icu-message-format`; ignore flag `ignore-icu-message-format`.
- Sub-check control through `icu-flags:*`: `xml` (loose XML tag support), `strict-xml` (all `<` must be escaped), `-highlight`, `-require_other` ("Disable requiring sub-messages to have an `other` selector"), `-submessage_selectors` ("Skip checking that sub-message selectors match the source"), `-types` (placeholder types must match source), `-extra` (no placeholders absent from source), `-missing` (no placeholders missing from source).
- Also `icu-tag-prefix:PREFIX` to require tag prefix.
- Directly relevant to Arabic: the default sub-message-selector check compares selectors against the source. Arabic needs six categories where English has two, so `-submessage_selectors` is the documented escape hatch. [U] whether the default check actually rejects extra categories; the flag exists, which suggests it can.

### 5.3 Arabic-relevant checks observed

- Kashida: id `kashida`, always enabled, ignore flag `ignore-kashida`; "The decorative kashida letters should not be used in translation. These are also known as Tatweel." (Arabic-specific.)
- Mismatched question mark: id `end_question`, always enabled; "Checks that question marks are replicated between both source and translation. The presence of question marks is also checked for various languages where they do not belong (Armenian, Arabic, Chinese, Korean, Japanese, Ethiopic, Vai or Coptic)." [U] exact behavior for an Arabic translation ending in `؟` against an English source ending in `?` is not spelled out.
- Maximum length: id `max-length`, enabled by `max-length:100` style flag; counts characters; "For English source strings, including English variants, this check warns when the source uses more than 85% of the configured length"; `xml-text` flag ignores tags; `replacements:` flag expands placeables first.
- Maximum size: rendered measurement, needs a font; limits: "widths up to 2,048 pixels, font sizes up to 256 pixels, and at most 64 explicit or wrapped lines and 16,000 characters after replacements"; over-budget "fail the check with a rendering-limit message instead of being measured at a different threshold"; previews clipped to 2,048 × 2,048. Fonts: TTF/OTF only, font groups per language "typically needed for non-latin languages".
- Translation states interact: enforced checks push a string to Needs editing, and the quality filter can exclude such strings from commits.

### 5.4 Observed check-list coverage (honest scope)

The checks page is long; my fetch returned roughly the first 44 check sections (alphabetical, ending at "Mismatching line breaks"). The remaining checks exist but were not observed in this pass. [U] Do not treat the list below as complete.

Observed beyond the ones above: Accelerator key; AI: Accuracy / Fluency / Formatting / Style / Terminology (populated asynchronously by the AI evaluation add-on, same filtering/ignore controls, never created by regular check processing); AsciiDoc markup; BBCode markup; Chars around XML tags; Consecutive duplicated words; Does not follow glossary; Double space; Fluent parts / references / inner HTML / syntax; Formatted strings (with per-format sub-checks: AngularJS interpolation, Automattic components, C format, C# format, ECMAScript template literals, i18next interpolation, ICU MessageFormat, Java format, Java MessageFormat, JavaScript, Laravel, Lua, Object Pascal, Objective-C, Percent placeholders, Perl brace, Perl, PHP, Python brace, Python, Qt, Qt plural, Ruby, Scheme, Vue I18n); Has been translated; Inconsistent; Inconsistent reStructuredText; Kashida; Markdown links / references / syntax; Maximum length; Maximum number of lines; Maximum size; Mismatched `\n`; Mismatched colon; Mismatched exclamation mark; Mismatched interrobang; Mismatched question mark; Mismatched semicolon; Mismatching line breaks.

- Special one: "Saving string failed" check records write errors to the translation file; "Each failed pending edit is retried at most once every seven days"; ignoring it does not discard the pending edit.

**Proposed place in our app (design only):** `check(id, key, kind: always|flag|format, default_enabled, severity, enforced, scope)`, `check_flag(string_id, flag, value)`, `check_result(string_id, check_key, state, message, span)`, `fixup_log(string_id, fixup, before, after)`. Screens: "Checks" settings with enforced toggle and inheritance origin, "String detail > Checks" with ignore action and flag editor, "Fixups" history. API: `POST /api/strings/{id}/checks/ignore`, `POST /api/checks/{key}/enforce`.

**Acceptance criteria (unexecuted):** (1) enforcing a check moves currently failing strings to Needs editing in the background and the API reports the count; (2) `icu-flags:-submessage_selectors` allows Arabic to add `zero/two/few/many` without a selector mismatch error; (3) kashida in a translation raises the kashida check and can be ignored per string; (4) a max-size check over 2,048 px fails with a rendering-limit message rather than a pass; (5) a string with an enforced failing check is excluded from commits under "Skip translations marked as needing editing".

## 6. Review states and workflows

### 6.1 States (eight, as listed)

Untranslated; Needs editing ("usually the result of fuzzy matching or translator action", e.g. gettext `fuzzy`); Needs rewriting (source changed); Needs checking (source/template strings needing developer review, e.g. from the Source edit add-on); Translated / Waiting for review (same state, label changes when reviews are on); Approved ("can no longer be changed by translators, but only by reviewers. Translators can only add suggestions to it"); Read-only (read-only flag, non-editable source string, or marked in the file); Suggestions ("stored in Weblate only and not in the translation file").

- "A state change only rewrites the file when the format can represent the change or when it makes pending content eligible for commit under the Translation quality filter."
- Formats that cannot store states: docs suggest the "Flag unchanged translations as Needs rewriting" add-on.

### 6.2 The three canonical workflows (settings given exactly)

| Setting                          | Direct translation | Peer review                  | Dedicated reviewers |
| -------------------------------- | ------------------ | ---------------------------- | ------------------- |
| Enable reviews                   | off                | off                          | on                  |
| Enable suggestions               | on                 | on                           | on                  |
| Suggestion voting                | off                | on                           | off                 |
| Automatically accept suggestions | 0                  | 2                            | 0                   |
| Translators group                | Users              | Users                        | Users               |
| Reviewers group                  | N/A                | N/A (all translators review) | Reviewers           |

- Peer review: "Suggestions become translations when given a predetermined number of votes."
- Dedicated reviewers: "Any user can edit unapproved translations; Reviewer can approve / unapprove strings; Reviewer can edit all translations (including approved ones); Suggestions can also be used to suggest changes for approved strings."
- Voting edge case: "When the vote threshold is reached, the suggestion can replace an approved translation even if the voters cannot review translations. A replacement returns to the waiting-for-review state when reviews are enabled." Read-only strings unchanged; votes recorded, suggestion stays pending.

### 6.3 Reviews and the commit gateway are separate controls

- "Enabling reviews alone does not keep unapproved translations out of commits. The translation quality filter provides that gateway."
- Translation quality filter (5.13) options: Commit all translations regardless of quality; Skip translations marked as needing editing (skips needs editing / rewriting / checking); Only include approved translations (requires Enable reviews).
- "The approved-only policy applies only to translations with reviews enabled. Languages with reviews disabled through Per-language workflow settings commit all translations, including those marked as needing editing."
- Editor notices: "Only approved translations are written to the translation file." / "Approval is required before this translation can be written to the translation file." "This notice does not confirm that your current edit was saved".
- Source reviews: Enable source reviews lets users report source issues; monolingual formats mark the source Needs editing; bilingual formats attach a "Source needs review" label (cannot edit sources in place).

### 6.4 Custom source language (2026.10) — chained translation

- Per project + language: translate from another language in the same project (e.g. regional variant from parent). "The selected language's translation is displayed as the source in the editor and used for translation checks, automatic translation, and translation memory. The original source strings and file identifiers remain unchanged."
- "Changing a parent translation marks its translated children as needing editing. Children are read-only while their parent is untranslated or needs editing, including when reviews are disabled. A parent that is translated (waiting for review) or approved permits editing. This restriction also applies through multiple levels of parent languages. Languages cannot depend on themselves or form a cycle."
- If the selected parent lacks the language or a matching string, children stay read-only; "it does not fall back to the component source".
- Constraints: setting is project+language only; "Languages selected as custom sources cannot be deleted until these workflow settings are cleared"; moving a component applies the destination project's settings; expensive checks run in background batches after save; TM: "Workflow changes affect new translation-memory updates", "A missing source does not create an active memory entry."

**Proposed place in our app (design only):** `translation.state` (8 values) with `state_reason`; `review_policy(project_id, lang, reviews_enabled, suggestions_enabled, voting_enabled, auto_accept_threshold, quality_filter)`; `source_parent(project_id, lang, parent_lang)`; `unit.read_only_reason`. Screens: "Workflow" settings with the three presets as one-click templates, "Language settings" with custom source language selector and a cycle check, "Editor" badges for Needs editing / Waiting for review / Approved / Read-only with reason tooltip. API: `POST /api/translations/{id}/approve`, `POST /api/suggestions/{id}/vote`, `PUT /api/workflow/{project}/{lang}`.

**Acceptance criteria (unexecuted):** (1) selecting a parent language that creates a cycle is rejected with the offending chain; (2) a child string stays read-only while the parent string is Needs editing, and becomes editable when the parent is Waiting for review; (3) with approved-only filter and reviews off for Arabic, Arabic strings commit regardless of approval; (4) vote threshold 2 replaces an approved string and resets it to Waiting for review; (5) the editor shows the approval-required notice without implying the edit was saved.

## 7. Continuous localization

### 7.1 Update path

1. Developers push; 2. optionally update translation files; 3. Weblate pulls and parses; 4. translators translate in UI or upload; 5. Weblate commits to its local repo; 6. push upstream.

- Update triggers: notification hooks (must "Enable hooks"), manual update, `AUTO_UPDATE`, `updategit` command/API/client. Post-update add-ons run after each update.

### 7.2 Lazy commits (batching contract)

Commits from the same author are grouped. Changes commit when any of: "Somebody else changes an already changed string"; "A merge from upstream occurs"; "An explicit commit is requested"; "A file download is requested"; "Change is older than period defined as Age of changes to commit on Component configuration".

- Commits are per component; the Squash Git commits add-on reduces count; a periodic task (`weblate.trans.tasks.commit_pending` with `{"hours": 0}`) can force frequent commits.

### 7.3 Push contract

- Push needs "Repository push URL"; "Push on commit" pushes when Weblate commits.
- "Push on update" (2026.10): push after an upstream update even with no translation commit; applies only when Push on commit is on; turn off "to avoid pushes, and the CI runs they trigger, caused only by upstream changes"; leftover merge commits then ride the next translation commit and can accumulate to trigger the unpushed-changes alert (`REPOSITORY_ALERT_THRESHOLD`).
- Push branch: empty means Repository branch; Gerrit: short branch name, options appended after `%` (e.g. `main%topic=l10n`).
- Merge style: Rebase / Merge (fast-forward when possible) / Merge without fast-forward; default `DEFAULT_MERGE_STYLE`.
- Protected upstream branches: use pull requests from Weblate, or waive the restriction for Weblate's push user.
- Lock on error: component (and linked components) locks on first failed push/merge/pull; auto-unlocks when no repository errors remain.

### 7.4 Conflict avoidance (documented recipes)

Change translation files in Weblate only; or lock Weblate while doing outside changes (`Lock Weblate translation` … `Unlock translations` around pull/update/push); or focus on Git operations. Repository maintenance and "Reset and reapply translations" recovery behavior are documented separately. [U] not read in depth here.

### 7.5 Propagation and reuse

- Translation propagation copies edits to matching strings across components in the same project "while translating; it does not copy translations merely loaded from the repository"; controlled by "Allow translation propagation".
- Automatic translation from other components: exact source+context first, then source-only; "Context matches take precedence over source component order; component order breaks ties". Critical rule for Arabic: "Weblate applies translations only when plural forms are compatible. If the source component uses different plural rules, pluralized strings are skipped and Weblate shows a warning, while single-form strings are still translated."
- Automatic translation modes: Add as translation / Add as "Needing edit" / Add as suggestion. One operation per component+language at a time; background operations defer busy translations.
- `state:empty` query fills only empty strings.

### 7.6 Limits observed

- File-mask scans: "limited to 100,000 traversal work units and five seconds"; exceeding either "fails the scan without using partial results".
- Suggestions: "All suggestions are scanned on a daily basis to remove duplicates and those matching current translations." Bulk accept is scoped to one user, one language, one component.

**Proposed place in our app (design only):** `repo_config(component_id, repo_url, push_url, branch, push_branch, merge_style, push_on_commit, push_on_update, age_of_changes_hours, lock_on_error)`; `commit_batch(id, component_id, author_id, opened_at, closed_at, commit_sha, push_state)`; `propagation_rule(project_id, enabled)`. Screens: "Component > Repository" settings with the push matrix, "Activity > Commits" showing batch grouping and push state, "Conflict help" panel with the three documented recipes. API: `POST /api/components/{id}/commit`, `POST /api/components/{id}/push`, `GET /api/components/{id}/repo-status`.

**Acceptance criteria (unexecuted):** (1) two edits by the same author within the age window produce one commit; (2) a download request flushes pending changes; (3) with push-on-update off, an upstream-only update creates no push; (4) a failed push locks the component and it unlocks automatically after a successful push; (5) propagation skips plural strings when source and target plural rules differ and reports the skip.

## 8. Arabic / RTL / i18n as observed on Weblate docs

- Plurals: "Languages like, for example, Czech or Arabic have more forms of plurals, and their rules for plurals are different as well." Each grammatical number gets a separate field "for a pre-defined set of cardinal numbers specific to the translation language", and labels include example counts, ranges like `10–20` inclusive. Observed: https://docs.weblate.org/en/latest/user/translating.html
- The plural formula is configuration, not CLDR by default: "The number of fields and how they are in turn used ... depends on the configured plural formula. Weblate shows the basic information and the Language Plural Rules by the Unicode Consortium is a more detailed description." So Arabic's six forms depend on the project's plural formula being set correctly. [U] default formula source not read.
- Kashida/Tatweel check exists and is on by default (id `kashida`).
- Question-mark check treats Arabic among languages where Latin question marks "do not belong" (id `end_question`). [U] exact pass/fail behavior for `؟`.
- Visual keyboard offers "Per-language characters provided by Weblate (e.g. quotes or RTL-specific characters)". Observed: https://docs.weblate.org/en/latest/user/translating.html
- Font groups are documented as "typically needed for non-latin languages" for the rendered max-size check.
- No dedicated Arabic RTL editor guidance, direction setting, Arabic-Indic digit policy or Hijri calendar support was observed on the pages read. Unknown. [U]

## 9. Cross-cutting edge cases

1. Reviews ≠ commit gate. Two independent switches; enabling reviews without the quality filter still commits unapproved text.
2. Per-language overrides can silently undo a project-wide policy; the docs warn to check overrides for every language in the approved-only workflow.
3. Custom source language chains make children read-only and forbid cycles; a missing parent string freezes children rather than falling back.
4. Glossary quality checking is opt-in, exact-match and explicitly expensive; a project expecting enforcement will not get it by default.
5. Terminology flags are maintenance state: deleting a generated entry recreates it until the flag is removed, and removing the flag leaves the entries behind.
6. Restricted components and shared TM are mutually exclusive in two directions (no contribution; on Hosted Weblate, cannot combine).
7. TM scoring ignores contexts the user cannot see; the same string can score differently for different users.
8. Autoclean deletes entries with a different target text for the same key, so stale translations do not linger, but file imports do linger.
9. Plural-rule mismatch silently skips pluralized strings during cross-component reuse.
10. Push-on-update exists specifically to stop CI storms; leaving it on with squash-merged PRs accumulates merge commits until the unpushed alert fires.

## 10. Open questions

- Whether the default ICU sub-message-selector check rejects Arabic's extra categories; the `-submessage_selectors` flag suggests it might. [U]
- Exact `end_question` behavior for Arabic `؟`. [U]
- Where Arabic's plural formula comes from in a fresh project (CLDR import vs manual). [U]
- The remainder of the check list (about half the page was beyond the fetch limit). [U]
- Weblate docs text license as distinct from the program license. [U]

## 11. Sources (all retrieved 2026-11-29)

- https://docs.weblate.org/en/latest/contributing/license.md — GPLv3 license check.
- https://docs.weblate.org/en/latest/workflows.html — states, three workflows, per-language precedence, custom source language, MT/LLM workflows, quality gateway, source reviews.
- https://docs.weblate.org/en/latest/admin/memory.html — TM scopes, scoring, status, autoclean, import limits, retention, rebuild.
- https://docs.weblate.org/en/latest/user/glossary.html — glossary as component, term types/flags, matching, language sync, service export.
- https://docs.weblate.org/en/latest/user/checks.html and https://docs.weblate.org/en/latest/user/checks.md — checks/fixups, ICU check and `icu-flags`, kashida, question mark, max length/size, observed check list (partial).
- https://docs.weblate.org/en/latest/admin/checks.html — enforced checks, location-based flags, font management limits.
- https://docs.weblate.org/en/latest/admin/projects.html — project/component settings incl. reviews, quality filter, suggestions, voting, auto-accept, push branch, merge style, push on commit/update, age of changes, lock on error, file-mask limits, glossary/restricted settings.
- https://docs.weblate.org/en/latest/admin/continuous.html — update path, lazy commits, push, protected branches, propagation.
- https://docs.weblate.org/en/latest/user/translating.html — suggestions, plural fields, special-text guidance, automatic suggestions/translation, plural-rule compatibility rule.
