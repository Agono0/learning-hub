> QUARANTINED (access-compliance hold, 2026-11-29): excluded from credit and reuse. Provenance kept. No factual falsity implied. Reason: the source site terms may restrict automated or systematic retrieval (Discourse meta ToS; Zotero terms 6(h) and Elsevier terms for citations), and earlier fetches predated that check. Do not fetch those domains automatically. Counted separately from credited totals.

> EVIDENCE: Zotero, Mendeley, Scrivener. Mendeley terms fetch failed. Scrivener is community-wiki evidence. Docs only.

# Chunk 49 — Family (c): Zotero, Mendeley, Scrivener (citations & writing mechanics)

Scope: PDF annotation extraction, citation keys and styles, bibliography formats, group libraries, binder/compile model, word-processor integration. Retrieved 2026-11-29 (no version pin available; retrieval date is freshness metadata only). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown, [S] secondary (official-forum community content). Nothing tested: no accounts, installs, plugin runs, or compiles executed. Zotero is AGPL — ideas only, docs only; no code copied.

## 0. License checks (before reading sources)

- Zotero: source code under GNU AGPL v3, wiki content CC-BY-SA 4.0 (post-2015) — from the official licensing page [V]. Consequence applied: mechanics described as ideas from documentation only; no source read or copied.
- Mendeley: Elsevier product (support center is elsevier.support) [V ownership]; exact license/terms page failed to fetch (mendeley.com/terms CRAWL_EMPTY_CONTENT) — treated as proprietary commercial [I, terms page unfetched U].
- Scrivener: commercial product sold by Literature & Latte (official product/overview page) [V commercial; license text itself not fetched U].

## 1. Zotero: PDF annotation extraction [V]

- Two highlight modes: unlocked (select text → color popup) and locked (pick tool+color once, every selection annotates) [V].
- Annotations created in the built-in reader live in the Zotero DATABASE, not the PDF: they are invisible to external readers unless the PDF is exported with embedded annotations; and external edits that add/delete/reorder/rotate pages break annotation positioning (page ops must be done from Zotero's Annotations tab) [V].
- Extraction to notes: "Add Item Note from Annotations" / "Add Standalone Note from Annotations" (whole PDF, from the reader or the items list); multi-item standalone notes via multi-select → "Create Note from Annotations"; drag individual annotations into an open note; or drag selected text directly into a note without creating an annotation (single-use quotes) [V].
- Every annotation added to a note carries (a) a link back to the PDF page ("Show on Page" — works in the built-in reader and most, not all, external readers: Acrobat/Windows, Preview/macOS, evince/Linux) and (b) a citation that the word-processor plugins can later insert [V]. Note templates customize the annotation-to-note format; colors and citations are independently hideable/restorable per note and per citation [V].

## 2. Zotero: word-processor integration and styles [V]

- Plugins for Word, LibreOffice, Google Docs, bundled and auto-installed with Zotero: dynamic bibliographies (insert a citation → bibliography updates; fix a title in the library → document updates on refresh) [V].
- Styles: CSL styles rendered by citeproc-js; community repository submission process; self-hosted styles served as vnd.citationstyles.style+xml are auto-recognized; citeproc-node wraps citeproc-js for server-side rendering; Zotero↔CSL item-type/variable mapping published (with an extension to export the mapping) [V].
- Citation keys: Zotero core documentation on the fetched pages does not define user-facing citation keys (the widely used citekey workflow is the third-party Better BibTeX plugin — outside official docs, noted only as scope) [U scoped to fetched pages].

## 3. Zotero: group libraries [V]

- Three group types with distinct file-sharing rules: Private (hidden from search/profiles; optional file sharing), Public Closed (public page, join by invitation/request; library visibility toggle; optional file sharing), Public Open (instant join; NO file sharing allowed) [V].
- Permission matrix: Library Reading (anyone on the internet / any group member), Library Editing (any member / only admins), File Editing (any member / only admins / none) [V]. Roles: member, administrator, owner (only owner deletes/transfers; group file storage counts against the OWNER's quota — docs recommend a shared team owner account) [V].
- Data model warning documented: group libraries are wholly separate copies — items dragged in do not reflect later edits until dragged back [V]. No member-count limit [V].

## 4. Mendeley (Reference Manager, cloud-first) [V, page dates 2022-04-06 to 2025-05-01 D]

- Mendeley Cite (Word add-in): insert citations + bibliography, change style, 7000+ CSL styles fetched from the CSL repository, powered by citeproc-js; works against the CLOUD library — Mendeley Desktop need not be installed or open [V].
- Library export formats: BibTeX (.bib), RIS (.ris), EndNote XML (.xml), plus Microsoft Word (.xml) in Reference Manager; export carries metadata only — PDFs are referenced, never embedded [V].
- Annotation export: per-file "Export PDF with Annotations" (embeds annotations into a saved copy) [V]. No database-level annotation→note extraction equivalent to Zotero's on the fetched pages [U scoped].
- Groups: member limits 25 (free) / 50 (paid storage) / 100 (Institutional Edition), not extendable; free account = 2 GB personal storage, 5 groups, 100 MB shared storage across ALL groups; storage upgrades apply to personal space only, never shared [V].

## 5. Scrivener: binder and compile model [V]

- Binder: free-form nested outline of folders/texts — a file can be a folder and vice versa (file groups); Draft/Manuscript folder holds compile-bound content, research sits outside it; Binder, Outliner and Corkboard are three synced views of the same structure [V]. Collections = saved-search or manual cross-cutting views over binder items (timelines, POV characters) without disturbing the structure [V].
- Compile problem (vendor's own framing): flexible structure vs uniform output formatting are at odds; Scrivener 2 solved it with outline-"levels", which tied formats to project structure [V, 2017-09-14 D].
- Scrivener 3's solution, the two-sided decoupling: Section Types belong to the PROJECT and say what each document IS (Chapter, Scene, Title Page; assignable via inspector/outliner/compile panel; templates ship preset types); Section Layouts belong to the COMPILE FORMAT and say how a kind of document is FORMATTED; compiling = mapping types→layouts. Compile formats are thus project-agnostic and reusable across structures; options are split project-level (contents, metadata, include comments/footnotes) vs format-level [V].
- Output targets include Word, PDF, Final Draft, plain text, ebooks (cover/TOC options); write-in-any-font then override formatting at compile [V].

## 6. Scrivener: reference-manager integration (temporary citations) [S — community wiki on the official Literature & Latte forum, 2023-01-27, WIP]

- Scrivener has no CWYW of its own; it supports TEMPORARY citation placeholders (e.g. @doe2024 or {Author, Year #Record}) inserted via Insert > Bibliography/Citations (⌘Y) after pointing Scrivener at a bibliography manager (user manual §20.4); the compiled output is then scanned by the reference manager (Endnote Format Paper accepts RTF/ODT/DOCX from "Scrivener and almost any other application") or processed by Pandoc/citeproc for Markdown/LaTeX paths [S].
- The wiki's stated tradeoff: CWYW locks you to one word processor + one manager and "can cause performance and stability issues" from constant updating; temporary citations stay tool-agnostic plain text [S]. Caveat recorded: Endnote BibTeX export keys differ from its default temporary-citation format — workflows must align the two [S].

## 7. Arabic/RTL and i18n observations (per product)

- Zotero: nothing about Arabic/RTL on the fetched pages [U]. (Citation-language switching exists in Mendeley Cite per a related support answer title, not fetched [U].)
- Mendeley: nothing about Arabic/RTL on the fetched pages; styles come from the CSL repository, so locale behavior is CSL's, not Mendeley's own [U scoped].
- Scrivener: nothing about Arabic/RTL on the fetched pages [U]. Explicitly unknown for all three — not absences.

## 8. Proposed place in our app (design only, per mechanism; not authority to implement)

- Zotero DB-side annotations → data model: annotation records keyed to (document, page, geometry) owned by our DB, not the file; an export-with-embedded-annotations path; page-mutation operations must route through us or be versioned, because external page edits orphan positions.
- Zotero annotation→note links → API: annotation objects carry a backlink (doc+page anchor) and a citation payload at creation, so any note surface can render "Show on Page" and cite later without re-derivation.
- Zotero group-copy model → data model: decide explicitly between shared-single-object vs copy-on-share; Zotero's copy model is simple but creates silent divergence — flag divergence to users if we copy.
- Mendeley cloud-first Cite → API: citation insertion service reads the cloud library only, so the writing surface never needs the local app — separates capture from citing cleanly.
- Scrivener types/layouts → data model: separate "what a section is" (project metadata) from "how it renders" (format presets); export = user-supplied mapping between the two. API: export endpoint takes (project, format_id, type→layout map).
- Scrivener collections → data model: saved-search views as first-class read-only lenses over the outline, never mutating order.
- Temporary citations → text contract: plain-text placeholders (@key) survive every export path; resolution happens post-compile by the citation engine, so the editor stays tool-agnostic.

## 9. Proposed acceptance criteria (unexecuted; grounded in sources; NOT evidence)

- [ ] An annotation created in the reader appears in the DB and in an exported PDF's embedded annotations (Zotero model).
- [ ] Adding an annotation to a note includes a working page backlink and a citation payload (Zotero).
- [ ] Changing a library item's title updates an inserted citation on refresh (Zotero dynamic bibliography).
- [ ] A public-open group refuses file sharing (Zotero group matrix).
- [ ] The same project compiles through two formats without touching project structure, by remapping types→layouts (Scrivener).
- [ ] A @key placeholder survives compile and resolves in post-processing (temporary-citation workflow).

## 10. Overlap with delivered chunks

- Family (c) is a new lane; no overlap with chunks 1-48 (note-taking tools). Zotero groups vs gap-1 permission matrices: different domain (reference libraries vs note workspaces); no duplicate credit taken. Nothing claimed distinct against chunks I do not hold.

## 11. Sources (exact URLs as fetched; measured tool times, ~01:31 EET)

- https://www.zotero.org/support/licensing [V] (fetch batch 173 ms)
- https://www.zotero.org/support/pdf_reader [V] (same batch)
- https://www.zotero.org/support/word_processor_integration/ [V] (same batch)
- https://www.zotero.org/support/groups [V] (same batch)
- https://www.zotero.org/support/dev/citation_styles [V] (same batch)
- https://www.elsevier.support/mendeley/answer/how-do-i-export-pdf-files-and-annotations-from-mrm [V, D 2024-11-05] (batch 164 ms)
- https://www.elsevier.support/mendeley/answer/how-can-i-export-my-library [V, D 2022-04-06] (same batch)
- https://www.elsevier.support/mendeley/answer/what-does-mendeley-cite-do [V, D 2024-04-02] (batch 159 ms)
- https://www.elsevier.support/mendeley/answer/what-citation-styles-are-available-in-mendeley [V, D 2025-05-01] (same batch)
- https://www.elsevier.support/mendeley/answer/how-many-members-can-be-in-a-group [V, D 2025-05-01] (same batch)
- https://www.elsevier.support/mendeley/answer/what-do-i-get-with-a-free-mendeley-account [V, D 2025-03-17] (same batch)
- https://www.literatureandlatte.com/blog/scrivener-3-redesigning-compile [V, D 2017-09-14] (batch 164 ms)
- https://www.literatureandlatte.com/blog/different-ways-of-setting-up-scriveners-binder-for-your-projects [V, D 2023-09-20] (same batch)
- https://www.literatureandlatte.com/scrivener/overview [V] (batch 623 ms)
- https://forum.literatureandlatte.com/t/using-scrivener-with-reference-software-wiki/132295 [S — community wiki on official forum, 2023-01-27, WIP] (batch 159 ms)
- Failed: https://www.mendeley.com/terms — CRAWL_EMPTY_CONTENT (623 ms batch)
