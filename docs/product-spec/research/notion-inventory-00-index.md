# Notion research — index and assembly notes

Docs-only feature research for the Learning Hub feature spec. No repo, branch or PR touched. No Notion source code copied.
All sources observed 2026-11-29. Checkboxes are proposed acceptance tests; none was executed against Notion.

## 1. Chunks

| File                     | Area                                                                                                                  | Lines (wc -l) | Non-blank | Sections | Proposed tests |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- | ------------- | --------- | -------- | -------------- |
| `notion-01-databases.md` | Databases, data sources, properties, views, relations/rollups, formulas, task layer, automations, forms, performance  | 1001          | 790       | 1–14     | 148            |
| `notion-02-blocks.md`    | Block model, nesting, synced blocks, rich text, content blocks, links/backlinks, lifecycle, content API, block limits | 645           | 487       | 1–14     | 107            |
| `notion-03-templates.md` | Database templates, applying templates via API, placeholders, page duplication, Marketplace                           | 433           | 324       | 1–11     | 66             |
| `notion-04-sharing.md`   | Roles, page sharing, connections, publishing, comments/mentions                                                       | 512           | 389       | 1–10     | 87             |
| `notion-05-api.md`       | Credential models, OAuth, capabilities, versioning, errors/retries, webhooks, search, Admin API, MCP                  | 413           | 321       | 1–16     | 49             |
| **Total**                |                                                                                                                       | **3004**      | **2311**  |          | **457**        |

Section numbering restarts at 1 in every chunk, so a reference always names the chunk: "chunk 1 §3.6", "chunk 5 §8.3".

## 2. Corrections applied

Two chunks had stale section numbers in their cover notes. Both files were corrected and re-sent with this index; the versions delivered now are the ones described above.

| Chunk | Was                      | Now                      | Why                                      |
| ----- | ------------------------ | ------------------------ | ---------------------------------------- |
| 3     | "exact URLs in §16"      | "exact URLs in §11"      | chunk 3 has 11 sections; sources are §11 |
| 3     | "unknowns listed in §15" | "unknowns listed in §10" | unknowns are §10                         |
| 4     | "exact URLs in §14"      | "exact URLs in §10"      | chunk 4 has 10 sections; sources are §10 |
| 4     | "unknowns listed in §13" | "unknowns listed in §9"  | unknowns are §9                          |

Chunks 1, 2 and 5 were checked at delivery and their cover-note numbers match their files (§14/§13 for 1 and 2; §16/§15 for 5).

Assembly note: the chunk 2 (blocks) correction below was applied by the assembler in `notion-inventory-02-blocks.md` section 9.2, not in the original chunk file, and no guaranteed idempotence is claimed anywhere. Earlier correction: §9.2 on idempotency now states only that appended child IDs are returned in the response, and that they cannot help when the response is lost. Idempotency keys are tagged **[INF]** as a proposal, not described as documented behavior.

## 3. Cross-references that cross chunk boundaries

All verified against the delivered files.

- chunk 2 §9 (content API) refers to chunk 1 §3.8 (schema limits) and §3.6 (property comments).
- chunk 4 §6 refers to chunk 1 §3.6 (property comments).
- chunk 5 §11 defers template mechanics to chunk 3; §7 (errors) and §13 (limits table) restate the content-side rate limits from chunk 2 §11 only as a summary line, with the detail left in chunk 2.
- chunk 1 §11 (API surface for databases) and chunk 5 §6 (versioning) touch the same header rules; chunk 1 describes the endpoint shapes, chunk 5 the version/error contract.

## 4. Where duplicated ground was avoided

- Rate limits: full table in chunk 2 §11; chunk 5 §13 repeats one line and points back.
- Connection capabilities: the user-facing effect is in chunk 4 §4; the capability matrix and limits are in chunk 5 §4. Neither repeats the other's table.
- Templates: chunk 1 covers the template block only as a block type; chunk 3 owns template behavior.
- Blocks vs databases: chunk 2 §2 owns the block model; chunk 1 §2 owns container semantics (page vs database vs data source) without restating block nesting.

## 5. Tag legend used across all chunks

- **[SV]** source-verified: stated in a source listed in that chunk's Sources section.
- **[DC]** dated claim: tied to a version, plan or date anchor.
- **[INF]** inferred design idea, a proposal only. Not Notion behavior.
- **[UNK]** unknown: not established by the sources read; listed in that chunk's Unknowns section.

Unknown IDs run UNK-1 through UNK-43, numbered continuously across chunks, each defined once in its chunk's Unknowns section and referenced inline where the gap is visible (chunk 5 ends at UNK-43).

## 6. Gaps and inaccessible sources

- `https://www.notion.com/help/databases`, `/help/templates`, `/help/views-filters-sorts` (old slug), `/help/databases-faqs`, `/help/import-export` returned `CRAWL_NOT_FOUND`. Covered through alternate slugs where possible; noted in chunk 1 §14.
- Not read, therefore not cited: the OAuth credential-security guide, individual Admin API endpoint pages, Workers and CLI guides, Agent Skills API pages, Notion Agent API pages, the pagination reference, and the `notion-as-code` beta guide. Chunk 5 §12 lists the surfaces they cover so the peer knows they exist.
- No Notion behavior in these chunks was tested against a live workspace; every checkbox is a proposed test.

## 7. Assembly order

1. Chunk 1 (databases) establishes objects, properties and views.
2. Chunk 2 (blocks) establishes the content model and the content API.
3. Chunk 3 (templates) builds on both.
4. Chunk 4 (sharing) is independent of 2 and 3, depends on 1 for database-property comments.
5. Chunk 5 (API platform) is last: it explains who the caller is and how calls fail, which the earlier API sections assume.
