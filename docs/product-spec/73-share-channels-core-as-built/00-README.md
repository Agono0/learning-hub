# 73 Shared material channels, core as built

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. Template: `../00-entry-template.md`. Nothing here was run: rules were read in code, tests were read by name, and no browser was opened.

## Scope

`packages/core/src/share-channels/` is 13 files and 2513 lines: the versioned channel format, the merge rules, invite tokens, share links, the host policy, bounded bodies, the manifest response, the HTTP transport, the sync coordinator, the library mappings both ways, collections, proposals and analytics. It is pure core: no database, no network except through an injected `fetch`.

This folder records what that code does. It does not record the product rules; those live in `09-collab-sync-ai/128-channel-invite-tokens.md` and its neighbours (129 update preview, 131 payload validation, 132 publishing rules, 133 merge outcomes, 146 host address rules, 147 address range classification).

## Why this is not a duplicate

Coverage was compared by mechanic, not by path:

| Existing entry                                                                                                                      | What it records                                                                    | Why folder 73 is not a duplicate                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `52-share-link-recipient-pages` SLK-101 to SLK-104                                                                                  | The recipient web pages and the `POST /api/share-channels` action shapes they call | Pages and handler call shapes, not the core. 73 records the modules the handler calls, with their own rules and limits |
| `50-handlers-as-built/13-sync-backup-export-import-handlers.md`                                                                     | Handler entry points for sync, backup, export and import                           | Handler wiring only; the transport, coordinator and merge rules are not recorded there                                 |
| `65-db-as-built/06-db-repos-import-tenancy-share.md`, `67-db-existing-modules-as-built/05-db-share-channel-credentials-as-built.md` | Persistence: channel repos and stored invite credentials                           | The database side. 73 covers the pure core; nothing here reads or writes a table                                       |
| `09-collab-sync-ai/128` to `147`                                                                                                    | Product rules for channels                                                         | Product targets, marked as such. 73 records what the shipped code does, including where it is narrower than a target   |

## Status legend

| Mark     | Meaning                                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------------------- |
| AS BUILT | The code is on main at the commit above. The entry names the files and lines, and says what is missing or weak. |

## Entries

| Id      | Title                                                 | Status   |
| ------- | ----------------------------------------------------- | -------- |
| SHC-101 | The manifest, versions and item identity              | AS BUILT |
| SHC-102 | Merge rules: learner state, conflicts and batch apply | AS BUILT |
| SHC-103 | Visibility gating and invite tokens                   | AS BUILT |
| SHC-104 | Share links and pasted share targets                  | AS BUILT |
| SHC-105 | Host policy and bounded bodies                        | AS BUILT |
| SHC-106 | The manifest response                                 | AS BUILT |
| SHC-107 | Transport: fetch, publish, retries and redirects      | AS BUILT |
| SHC-108 | The sync coordinator and its store                    | AS BUILT |
| SHC-109 | Library mapping: publish out and import back          | AS BUILT |
| SHC-110 | Collections, proposals and manifest analytics         | AS BUILT |

## Files this folder records

| Area    | Files                                                            | Tests (names read from the tree, not run)                                                                                    |
| ------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Format  | `engine.ts` (632)                                                | `packages/core/tests/share-channels.test.ts`                                                                                 |
| Links   | `links.ts` (153), `invites.ts` (41)                              | `share-channels-links.test.ts`, `share-channels-invites.test.ts`                                                             |
| Hosting | `host-policy.ts` (202), `bounded-body.ts` (122), `serve.ts` (61) | `share-channels-host-policy.test.ts`, `share-channels-host-policy-translated.test.ts`, `share-channels-bounded-body.test.ts` |
| Wire    | `transport.ts` (739)                                             | `share-channels-transport.test.ts`, `share-channels-transport-limits.test.ts`, `apps/web/tests/share-channels-sync.test.ts`  |
| Library | `publish.ts` (130), `import.ts` (174)                            | none of its own; covered through `share-channels.test.ts` and the web import tests                                           |
| Bundles | `collections.ts` (97), `proposals.ts` (95), `analytics.ts` (74)  | `share-channels-collections.test.ts`, `share-channels-proposals.test.ts`, `share-channels-analytics.test.ts`                 |

No test file is named `serve.test.ts`: the manifest response is covered through the web route tests (`apps/web/tests/share-channels-manifest-route.test.ts`). Nothing above was run.
