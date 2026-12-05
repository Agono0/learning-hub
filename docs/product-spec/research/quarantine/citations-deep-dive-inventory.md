> QUARANTINED (access-compliance hold, 2026-11-29): excluded from credit and reuse. Provenance kept. No factual falsity implied. Reason: the source site terms may restrict automated or systematic retrieval (Discourse meta ToS; Zotero terms 6(h) and Elsevier terms for citations), and earlier fetches predated that check. Do not fetch those domains automatically. Counted separately from credited totals.

> EVIDENCE: citations deep dive, replacement for citations-deep-dive-inventory.md, zero extra credit.

# Chunk 50 — Family (c) deep dive: Zotero note templates & sync, Mendeley citation language, Scrivener snapshots & Pandoc paths

Scope: deepening chunk 49. Retrieved 2026-11-29 (no version pin available; retrieval date is freshness metadata only). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown, [S] secondary (official-forum community content). Nothing tested. Licenses: Zotero AGPL v3 carried from chunk 49 (verified at https://www.zotero.org/support/licensing: "the source code of the Zotero project is released under the GNU Affero General Public License (version 3)" — ideas only, docs only, no code read). Mendeley: Mendeley-specific terms page not fetched (mendeley.com/terms returned CRAWL_EMPTY_CONTENT in chunk 49's round); Elsevier's general website terms (https://www.elsevier.com/legal/elsevier-website-terms-and-conditions, fetched this round) state Content "is owned by Elsevier, its licensors or its content providers and is protected by copyright, trademark and other intellectual property" — these terms bind Elsevier services that link them; whether Mendeley's product terms add or narrow anything is unknown [U]. Scrivener: product license/terms unknown [U] — literatureandlatte.com/licence fetch failed (CRAWL_LIVECRAWL_TIMEOUT this round); only the commercial product page was verified (chunk 49).

## 1. Zotero note templates (the annotation→note formatting engine) [V]

- Location and scope: three templates, edited via Preferences → Advanced → Config Editor under `annotations.noteTemplates`: one for highlight annotations, one for note annotations, one for the title of notes created from all annotations [V].
- Language: basic HTML plus `{{variables}}` with parameters, and `{{if}}/{{elseif}}/{{else}}/{{endif}}` conditionals supporting equality tests on variable values. Default highlight template is `<p>{{highlight}} {{citation}} {{comment}}</p>`; quotation marks are automatic around highlights [V].
- Variables and parameters (documented exhaustively): `highlight` with `quotes` (omitted = quotes unless inside a blockquote; 'true' = always; 'false' = never, and then the highlight must sit inside a blockquote to remain an active annotation); `citation`; `comment`; `color` (eight named hex values: yellow #ffd400, red #ff6666, green #5fb236, blue #2ea8e5, purple #a28ae5, magenta #e56eee, orange #f19837, gray #aaaaaa) intended primarily for conditionals; `tags` with a `join` parameter [V].
- Documented example semantics: color-based routing (red highlight → `<h2>` without quotes; blue → blockquote with optional comment paragraph; else default paragraph with `#`-prefixed joined tags) — i.e. annotation color can drive document structure [V].
- Edge case documented: with `quotes='false'` outside a blockquote, the highlight loses its active-annotation status (the page-backlink/citation binding) [V].

## 2. Zotero sync and web library [V]

- Hard split: DATA syncing (items, notes, links, tags — everything except attachment files) is free and unlimited; FILE syncing (PDFs/media) is a separate, optional layer via Zotero Storage (300 MB free, paid tiers; the only option that syncs GROUP-library files and gives web access to attachments) or WebDAV (personal library only — group libraries cannot use WebDAV) [V].
- Conflict model: automatic bidirectional sync within seconds; conflicting edits between syncs produce a manual conflict-resolution dialog (user picks a version); a new computer pulls the entire library down on sign-in [V].
- Web library: data syncing exposes the whole library at zotero.org from any computer, independent of file syncing [V].
- Documented failure mode: storing the Zotero data directory inside a generic cloud-sync folder is "extremely likely to corrupt your Zotero database and should not be done"; sanctioned alternatives are full-directory copy while closed (backup/restore style) or linked-files for attachments with external sync [V].

## 3. Mendeley Cite: style and language switching [V, page dated 2019-03-29 D]

- Citation Settings tab shows current style + current citation LANGUAGE with a live preview; "Search for another style" goes beyond the local list into the style repository; "Add a custom style" accepts user styles; "Change citation language" lists available languages and updates the document on selection [V].
- The available-language list is not enumerated on the page, so whether Arabic is among them is unknown [U]. RTL/citation-language interaction: nothing on the fetched page [U].

## 4. Scrivener snapshots (per-document versioning) [V, 2022-07-13 and 2022-07-20 D]

- Model: a snapshot freezes ONE document (never the project) at a point in time; explicitly not a backup substitute. Take via Documents > Snapshot (single or multi-document selection), titled snapshots via a dialog, shortcuts Cmd/Ctrl+5 and titled Cmd-Ctrl+5 / Shift+Ctrl+5; binder icons fold a corner and the Inspector camera dots when a document has snapshots [V].
- Annotation trick documented: an inline annotation at the top of the document text stays visible in every snapshot view — the vendor-recommended way to record why the snapshot was taken [V].
- Snapshots Manager: project-wide list with content preview and search; actions: reveal in Binder, rename, delete, EXPORT a snapshot (sharing a frozen section with an editor/co-author without the project) [V].
- Compare: highlights changes between a snapshot and current text at three documented granularities — By Paragraph (large structural changes), By Clause (dialogue/sentence-level), By Word (copyedits) — deletions in red, replacements in blue per the vendor example [V].
- Restore: copy-paste (destroys current text) or Roll Back, which asks for confirmation AND offers to take a fresh snapshot of the current state first — a built-in undo-of-the-undo [V].

## 5. Scrivener→reference-manager compile paths [S — official-forum community wiki, 2023-01, WIP]

- Three documented Zotero workflows, simplest to most flexible: (1) RTF Scan: write with `{Smith et al., 2009}` placeholders (Quick Copy style from the Zotero Style Repository supplies the format; ⌘Y → search → ⇧⌘C → paste), compile to RTF, then Zotero's Tools > RTF Scan resolves them. Caveats documented: footnote/endnote styles need a real word processor to render; ambiguous citations, prefixes/suffixes/locators and accented characters are weak points. (2) ODF-Scan plugin (Zotero 7+): compile to ODT/DOCX, scan with Tools > ODT Scan; supports both `scannable cite` and Pandoc-style `{See | Smith, (2012) |p. 45|zu:2433:WQVBH98K}` / `[@smith2012 p.45]` placeholders, and converts both ways between placeholder and live Zotero citations (useful for round-tripping into Scrivener). (3) Better BibTeX + Pandoc: BBT keeps a synced BibLaTeX/CSL-JSON export; Scrivener compiles via MultiMarkdown→Pandoc post-processing with `--citeproc --bibliography <file> --csl <style>`; a BBT pandoc filter can turn placeholders into LIVE Zotero citations in DOCX/ODT (requires Zotero running, reads the DB directly) [S].
- Pattern generalization documented: JabRef mirrors the same flow (configurable cite command, Pandoc `[@key1; key2]`, LibreOffice converter for ODT-native linked citations); Endnote's path uses its own `{Author, Year #Record}` placeholders + Format Paper over RTF/ODT/DOCX [S].

## 6. Arabic/RTL observations (per product)

- Zotero: nothing on the fetched note-templates/sync pages [U]. Mendeley: citation-language list unenumerated, Arabic inclusion unknown [U]. Scrivener: nothing on snapshot/compile pages [U]. Unknown, not absent, for all three.

## 7. Proposed place in our app (design only, per mechanism; not authority to implement)

- Zotero note templates → API: a template layer between extraction events and note insertion, with a restricted expression surface (variables, conditionals, equality on a closed value set like color); sandboxed — never arbitrary code. Data model: template per (annotation_type) with a title template alongside.
- Color-routed structure → data model: annotation color is semantic metadata users can program against (e.g. red = heading), so colors must be a fixed, documented enum, not free-form.
- Zotero data/file sync split → architecture: metadata sync free/unlimited, binary sync a separately-priced layer; group files only on the first-party store (Zotero Storage) — the WebDAV personal-only restriction shows federation costs.
- Zotero corruption warning → ops: document that the live DB directory must never sit inside generic folder sync; offer linked-file mode for users who insist on external file sync.
- Scrivener snapshots → data model: per-document frozen versions decoupled from project backups; snapshot carries title + inline reason; manager supports search, rename, delete, single-snapshot export. API: snapshot CRUD + compare endpoint with paragraph/clause/word granularity + rollback that auto-offers a pre-rollback snapshot.
- Mendeley citation language → data model: citation locale is a document-level setting, independent of UI locale, applied at render time by the CSL processor — keep them separate.
- Pandoc placeholder paths → text contract: support at least two placeholder syntaxes (author-year and @key) and resolve them in post-compile, never in-editor, so documents stay portable across citation engines.

## 8. Proposed acceptance criteria (unexecuted; grounded in sources; NOT evidence)

- [ ] A template with `{{if color == '#ff6666'}}` routes red highlights to a different output form (Zotero templates).
- [ ] `quotes='false'` outside a blockquote drops active-annotation status (Zotero edge case).
- [ ] Metadata sync works with file sync disabled; group files fail on third-party WebDAV (Zotero split).
- [ ] A conflict on both sides surfaces a resolution dialog, not silent last-write-wins (Zotero).
- [ ] Roll Back offers to snapshot the current state first (Scrivener).
- [ ] Compare renders the same diff at paragraph, clause, and word granularity (Scrivener).
- [ ] A `{Author, Year}` placeholder and an `@key` placeholder in the same manuscript both resolve post-compile (Pandoc paths).

## 9. Overlap with chunk 49 (explicit)

- Duplicates: annotation→note basics (Show on Page, citation payloads) = chunk 49 §1; word-plugin dynamics = 49 §2; Mendeley Cite cloud model and style count = 49 §4; Scrivener binder/compile/types-layouts and temp-citation concept = 49 §5-6.
- Distinct semantics credited here: the template language itself (variables, conditionals, color enum, quotes/active-annotation edge case); the data-vs-file sync split with quotas, WebDAV personal-only rule, conflict dialog, corruption warning; Mendeley document-level citation-language switching; the full snapshot lifecycle (titled/multi-doc, manager, export, three compare granularities, pre-rollback snapshot offer, inline-annotation reasons); the three concrete Zotero-Scrivener compile pipelines with their documented caveats [S].

## 10. Sources (exact URLs as fetched; measured tool times, ~01:33 EET)

- https://www.zotero.org/support/note_templates [V] (fetch batch 174 ms)
- https://www.zotero.org/support/sync [V] (same batch)
- https://www.literatureandlatte.com/blog/use-snapshots-in-scrivener-to-save-versions-of-your-projects [V, D 2022-07-13] (same batch)
- https://www.literatureandlatte.com/blog/how-to-manage-compare-and-restore-snapshots-in-your-scrivener-projects [V, D 2022-07-20] (same batch)
- https://www.elsevier.support/mendeley/answer/how-do-i-change-the-citation-style-or-citation-language-used-by-mendeley-cite [V, D 2019-03-29] (same batch)
- https://forum.literatureandlatte.com/t/using-scrivener-with-reference-software-wiki/132295 [S — community wiki on official forum, 2023-01-27, WIP; posts dated 2023-01-28] (fetched chunk-49 round, 159 ms)
- https://www.elsevier.com/legal/elsevier-website-terms-and-conditions [V — Elsevier general terms, quoted for licensing above] (fetch 10163 ms, live-crawl)
- Searches this round (515 ms total for four): zotero.org (note templates, sync), literatureandlatte.com (snapshots, pandoc). Failed fetches: https://www.literatureandlatte.com/licence — CRAWL_LIVECRAWL_TIMEOUT.
