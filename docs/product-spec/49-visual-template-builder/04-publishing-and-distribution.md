# 49.04 Visual template builder: publishing and distribution

**Status:** reachable - `apps/web/app/shared/page.tsx` exists and the import graph reaches it; `apps/web/tests/share-channels-manifest-route.test.ts` imports it; not driven in a browser.

Repo checked at branch head `docs/product-spec-1`. Template: `../00-entry-template.md`. Everything below is our design unless a Sources line says otherwise. The base is the existing shared material channel system (`docs/share-channels.md`, lh-share/v2), read in full for this folder. Its code in `packages/core/src/share-channels/engine.ts` declares a content type enum with `deck` and `course` (verified at the checked tip); a template is a third type. Channels already give: a signed manifest with checksums, versions, `link` or `invite` visibility, invite tokens (`lh2.` plus a 128-bit truncated HMAC), conditional fetches, merge that keeps learner state, hosting on a peer instance, subscription pull requests, analytics and collections. We reuse all of that and add what a visual template needs.

Terms used here: a **draft** is the creator's working copy. A **release** is an immutable, versioned snapshot of a draft. A **channel** is the existing per-creator publish stream. An **installed copy** is a template on a learner's device. A **subscription** is a learner's link from an installed copy to a channel.

### VTB-400 Release package

- **Parent / sub-features:** root of area. Children VTB-400.1 (manifest), VTB-400.2 (content-addressed files), VTB-400.3 (signature), VTB-400.4 (size limits)
- **What it does:** Turns a draft into one immutable package that can be hosted anywhere, verified on arrival and applied offline.
- **Rules and edge cases:**
  - 1. A release package has a manifest and a set of files named by SHA-256: the document, each asset, each embedded blueprint (VTB-350) and the string tables.
  - 2. The manifest lists: `templateId`, `releaseId`, `version` (VTB-500), `schema`, `minAppVersion`, `files` (hash, size, role), `dependencies` (VTB-420), `changeLog` entry (VTB-520), `publishedAt`, `author handle`, `languages`.
  - 3. The manifest is signed with the creator's channel key, and verified by the learner's device before anything is read. A signature failure refuses the package and names the failed check (hash of file X, or signature).
  - 4. A release is never edited. A fix is a new release with a higher version.
  - 5. Package limits (proposal): 10 MB in total including assets, 20,000 nodes, 40 pages. Larger packages are refused at publish with the limit name.
  - 6. The package builder is deterministic: the same draft revision produces byte-identical files and the same hashes, so a republish with no change is detected and refused ("no changes since 1.2.0").
  - 7. Files not in the manifest are ignored and reported. A manifest file that is missing fails the install.
  - 8. The creator handle is the learner-chosen handle used by channels today, never a real name.
- **Data:** table `template_releases` (new): `release_id`, `template_id`, `version`, `manifest_json`, `created_at`, `status` (published, withdrawn). Files in a blob table or on disk by hash (`unknown` which; follow the pattern used by hosted manifests in `share_channel_manifests`).
- **API and events:** server routes `POST /share/templates/publish`, `/share/templates/releases`, mirrored as web actions, MCP tools and CLI subcommands, following the naming in `docs/share-channels.md` (names are proposals). Events `template.release.published`, `template.release.refused`.
- **UI:** the publish dialog (VTB-430).
- **Repo placement:** core `packages/core/src/template-package/manifest.ts`, `build.ts`, `verify.ts` (new); extend `ChannelContentTypeSchema` in `packages/core/src/share-channels/engine.ts`; db `packages/db/src/repos/template-releases.ts` (new).
- **Dependencies:** VTB-100, VTB-160, share channels.
- **Acceptance:**
  - [ ] Identical drafts produce identical manifests.
  - [ ] A tampered file fails verification with its name.
  - [ ] A republish with no change is refused.
  - [ ] Over-limit packages are refused at publish.
- **Test plan:** unit (determinism, hash and signature), handler (publish, list releases), fixture test (tamper each file in turn).
- **Sources:** Webstudio stores the project as JSON and compiles a deployable app from it in a separate step, and a publish creates a "prod" build snapshot (architecture article, verified; "dev" and "prod" build detail from a third-party summary, https://deepwiki.com/webstudio-is/webstudio/7.1-database-schema, unverified). We use the snapshot idea only. Signed manifests and checksums are existing channel behavior (`docs/share-channels.md`).
- **Baseline:** `[~]` channels publish decks and courses with checksums (`engine.ts`); no template type.
- **Arabic and RTL:** The manifest lists languages and whether an RTL variant exists. No direction-specific behavior in the format.

### VTB-410 Channel integration for templates

- **Parent / sub-features:** child of VTB-400. Children VTB-410.1 (content type), VTB-410.2 (item mapping), VTB-410.3 (sync), VTB-410.4 (hosting)
- **What it does:** Publishes and syncs templates over the same channels, hosts, tokens and sync logs as decks and courses.
- **Rules and edge cases:**
  - 1. The channel content type enum gains `template`. A channel holds one content type.
  - 2. A channel item for a template is one per **node group** the creator can update independently: each page, each part, each token set, each string table, each embedded blueprint. Item ids derive from stable node group ids, so merge state survives republishes (the same rule channels use for deck cards and lessons).
  - 3. The item content is the group's JSON, within the channel's per-item byte cap (`MAX_ITEM_CONTENT_BYTES` in `packages/core/src/share-channels/bounded-body.ts`). A group over the cap is split by page (a page over the cap fails publish).
  - 4. Sync uses the existing transport: fetch manifest, verify schema and checksums, apply pending versions through the merge, record one sync record per attempt.
  - 5. Visibility is chosen per channel (`link` or `invite`), default `invite`. Publishing is private by default: a new template channel is not reachable until the creator confirms visibility.
  - 6. The creator can host the channel on their own instance (existing hosting) or serve the manifest and package from any HTTPS host.
  - 7. A template never needs more than one channel round trip to check for updates (conditional manifest fetch, 304 when unchanged).
- **Data:** reuses `share_channel_*` tables with the new content type. Template-specific state in `template_installs` (VTB-450).
- **API and events:** existing share routes with `contentType: "template"`.
- **UI:** publish dialog (VTB-430), the Shared page Hosting tab lists template channels with a badge.
- **Repo placement:** `packages/core/src/share-channels/` (extend), `packages/core/src/template-package/channel-items.ts` (new), `apps/web/app/shared/page.tsx` (extend list), `apps/web/src/server/handlers/share-channels/route.ts` (extend).
- **Dependencies:** VTB-400, share channels.
- **Acceptance:**
  - [ ] A template publishes, a second device subscribes and installs it.
  - [ ] Republishing keeps item ids for unchanged groups.
  - [ ] A page over the item cap fails publish with the page name.
  - [ ] Channel default visibility is invite and not reachable until confirmed.
- **Test plan:** unit (item mapping), handler (publish, subscribe, sync), existing channel tests must still pass.
- **Sources:** `docs/share-channels.md` and `packages/core/src/share-channels/engine.ts` (read). Our design.
- **Baseline:** `[~]` as above.
- **Arabic and RTL:** No direction-specific behavior.

### VTB-420 Dependencies a template declares

- **Parent / sub-features:** child of VTB-400
- **What it does:** Lets a template say what it needs: decks, tags, a minimum app version, widgets, data sources. The learner sees this before installing, and the template cannot reach anything it did not declare.
- **Rules and edge cases:**
  - 1. The manifest lists `needs.appVersion`, `needs.widgets` (kinds and `since`), `needs.dataSources`, `needs.capabilities` and `needs.content` (decks, notes or courses the template expects).
  - 2. Content the template ships (a starter deck inside the package) is installed as new learner-owned items on install. Content it only references (a deck the learner must pick) is mapped by the learner on install.
  - 3. The install sheet shows needs in plain words and lets the learner map each reference to one of their decks or skip it. A skipped reference makes its widgets show an empty state.
  - 4. A data source reading `content` is limited to the references the learner mapped (VTB-340 rule 2).
  - 5. The validator computes needs from the document at publish. A creator cannot declare fewer than the document uses; extra declared needs are allowed with a warning.
  - 6. An app that lacks a needed widget or version shows the update-the-app state and does not install a broken copy.
- **Data:** `needs` object in the manifest; learner mapping in `template_install_state`.
- **API and events:** event `template.install.mapped`.
- **UI:** install sheet (VTB-440).
- **Repo placement:** core `template-package/needs.ts` (new).
- **Dependencies:** VTB-400, VTB-340.
- **Acceptance:**
  - [ ] Declared needs always cover used widgets, sources and capabilities.
  - [ ] An unmapped reference gives an empty state, not an error.
  - [ ] A template cannot read a deck the learner did not map.
- **Test plan:** unit (needs computation), property test (random documents: computed needs cover usage), UI.
- **Sources:** our design.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** Needs text is localized.

### VTB-421 Template details page

- **Parent / sub-features:** child of VTB-400
- **What it does:** The page a learner sees before and after install: what the template is, who made it, what it needs, languages, the change log and the update history.
- **Rules and edge cases:**
  - 1. Shows title, description, handle, version, release date, size, languages with completeness, needs (VTB-420), screenshots rendered by the app from the document (not uploaded images that could mislead).
  - 2. Shows the change log with every version (VTB-520), newest first.
  - 3. Shows incomplete languages and a not-RTL-tuned notice when the manifest has no RTL variant.
  - 4. A link back to the creator's channel and to report the template (see `../07-design-marketplace/` MKT moderation entries for reports, if the template is listed there).
- **Data:** manifest and change log.
- **API and events:** none.
- **UI:** states: loading, offline (uses the stored manifest), withdrawn release, update available.
- **Repo placement:** `apps/web/app/shared/templates/[id]/page.tsx` (new, `unknown` whether the static export supports dynamic routes in this form; check `docs/native.md` and use a query string route if not).
- **Dependencies:** VTB-400, VTB-520.
- **Acceptance:**
  - [ ] Screenshots are rendered from the document.
  - [ ] Works offline from the stored manifest.
- **Test plan:** UI, visual.
- **Sources:** our design. Release notes rules overlap `../07-design-marketplace/41-release-notes.md` (MKT-4000).
- **Baseline:** `[ ]`.
- **Arabic and RTL:** Page mirrors, and shows the template's languages in their own script.

### VTB-430 Publish checklist and confirmation

- **Parent / sub-features:** child of VTB-400. Children VTB-430.1 (checks), VTB-430.2 (visibility), VTB-430.3 (confirmation)
- **What it does:** A last review before a release leaves the creator's device. Publishing is shown, confirmed and never automatic.
- **Rules and edge cases:**
  - 1. The checklist runs the readiness checks (VTB-280) and shows the result. Errors block the button.
  - 2. The dialog shows what will be published: version, channel, visibility, size, file count, languages, needs and the change note.
  - 3. Visibility is shown in words ("anyone with the link can install" or "only people with an invite"). Changing it from invite to link needs a second confirmation.
  - 4. Publishing is a deliberate action by the creator. The app never publishes from a background job or a schedule in the first wave.
  - 5. The creator confirms that they made or have rights to the content and assets, and that the template contains no personal data. The confirmation is stored with the release as `rightsConfirmedAt`.
  - 6. A dry run builds the package and verifies it as a learner device would, without publishing.
  - 7. A release can be withdrawn later (VTB-540). Withdrawal does not delete installed copies.
- **Data:** `rightsConfirmedAt` on `template_releases`.
- **API and events:** `template.release.published`.
- **UI:** dialog with a summary list and a confirm button; states: checks running, blocked, ready, publishing, published, failed (with retry).
- **Repo placement:** `template-studio/PublishDialog.tsx` (new).
- **Dependencies:** VTB-280, VTB-400.
- **Acceptance:**
  - [ ] Cannot publish with an error present.
  - [ ] Changing to link visibility needs a second confirmation.
  - [ ] Dry run verifies the package.
- **Test plan:** UI, handler.
- **Sources:** our design. Webstudio's share links carry the warning that links work like access keys (https://docs.webstudio.is/university/foundations/share-links, verified); we adopt the idea that sharing by link is a stronger action than inviting and word it that way.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** Dialog mirrors.

### VTB-435 Share links and what a recipient may do

- **Parent / sub-features:** child of VTB-400
- **What it does:** Defines what someone who receives a template can do, so the choices are few and clear.
- **Rules and edge cases:**
  - 1. Recipient levels: **View** (open and try the template read-only, nothing installed), **Install** (subscribe and use), **Remix** (install with permission to copy the document into their own drafts and publish a derived template).
  - 2. Remix is off by default. When on, a derived template keeps a visible credit line to the original creator handle and the original licence line (VTB-440).
  - 3. Link channels allow View and Install. Invite channels allow whatever the token says.
  - 4. Content-only editing for a collaborator is a separate role in the existing proposal system: a collaborator proposes changes and the creator accepts (`docs/share-channels.md`, "Subscription pull requests"). The first wave does not give anyone live edit access to a creator's draft.
  - 5. A creator can revoke future access by rotating the channel secret (existing behavior: rotation invalidates outstanding tokens). Revocation does not remove installed copies.
- **Data:** token claims for level (extension to the invite token; token format changes need the same re-issue rule the channels document states).
- **API and events:** existing.
- **UI:** channel settings with the three levels explained in one line each.
- **Repo placement:** `packages/core/src/share-channels/engine.ts` (token claims, extend, `unknown` how best to version the token without breaking `lh2.` tokens).
- **Dependencies:** VTB-410.
- **Acceptance:**
  - [x] View never installs anything.
  - [x] Remix off by default and credits the original when on.
  - [x] Rotating the secret refuses old tokens.
- **Test plan:** unit (token levels), handler.
- **Sources:** Webstudio share link types (view, content, build, admin) and clone permission, with a note that a Pro tier can disable copying: https://docs.webstudio.is/university/foundations/share-links (verified). Our levels and defaults differ and the paid gating is not adopted.
- **Baseline:** `[~]` invite and link visibility exist; recipient levels do not.
- **Arabic and RTL:** No direction-specific behavior.

### VTB-440 Install, licence and export

- **Parent / sub-features:** child of VTB-400. Children VTB-440.1 (install sheet), VTB-440.2 (licence line), VTB-440.3 (file import and export), VTB-440.4 (remove)
- **What it does:** Installing a template into the learner's workspace, importing from a file, and exporting a template as a file for sharing without a host.
- **Rules and edge cases:**
  - 1. The install sheet shows details (VTB-421), needs (VTB-420), the licence line, and what is created: pages in the learner's page tree, bundled content, and the subscription.
  - 2. Install creates an installed copy and a subscription. It does not create learner data beyond that, and it does not run anything.
  - 3. The licence line is a short field with a fixed list of choices plus free text up to 200 characters (see `../07-design-marketplace/25-licensing-and-attribution.md`, MKT ids) and is shown before install.
  - 4. Import from a file uses the same verification as a channel package. A file install has no subscription until the learner adds a host address.
  - 5. Export produces one file with the package (manifest and files). A draft can also be exported as a draft file that is not signed.
  - 6. Removing a template asks what to do with learner data: keep it as standalone pages, or delete it. The default keeps it.
  - 7. Installing the same template twice on one device is refused with a link to the existing copy.
- **Data:** table `template_installs` (new): `install_id`, `template_id`, `channel_id`, `installed_version`, `installed_at`, `state` (active, paused, removed), `host_url`.
- **API and events:** `template.installed`, `template.removed`.
- **UI:** install sheet, removal sheet.
- **Repo placement:** db `repos/template-installs.ts` (new), web `apps/web/src/components/template-runtime/InstallSheet.tsx` (new).
- **Dependencies:** VTB-400, VTB-420.
- **Acceptance:**
  - [ ] Install creates pages and a subscription and nothing else.
  - [ ] Removal defaults to keeping learner data.
  - [x] Duplicate install refused.
- **Test plan:** handler, UI, manual (file import offline).
- **Sources:** our design.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** Licence line can be in any language, with direction isolation.

### VTB-450 Installed copy and learner state

- **Parent / sub-features:** child of VTB-400. Children VTB-450.1 (what is creator owned), VTB-450.2 (what is learner owned), VTB-450.3 (sync across devices)
- **What it does:** Keeps what the creator owns separate from what the learner owns inside one installed copy, so updates never need to guess.
- **Rules and edge cases:**
  - 1. Creator-owned: the document groups the release shipped (pages, parts, tokens, strings, embedded blueprints) at the installed version.
  - 2. Learner-owned: input widget values, variable values, link confirmations, chosen language, widgets the learner added to a page (VTB-510 rule 4), per-node overrides the learner made on open nodes, and all study data (cards, scheduling, notes) which live in the app's normal tables.
  - 3. Creator-owned and learner-owned data are stored in separate rows. An update replaces creator-owned rows only.
  - 4. Both are covered by the app's encrypted sync (`packages/db/src/sync.ts`, `packages/core/src/crypto-sync.ts`), so an installed copy and its learner state appear on the learner's other devices. A device that has not yet fetched the release gets it through the channel on its next check.
  - 5. Sync of edits to existing rows may not propagate between devices today (an unverified report from recent repo review work: row merge compares creation time only). Before implementing, read `packages/db/src/sync.ts` and confirm. Until confirmed, learner state tables use insert-only rows (a new row per change with a sequence number, latest wins on read) and do not rely on row update propagation.
  - 6. Uninstalled copies leave no creator-owned rows.
- **Data:** tables `template_install_docs` (creator-owned), `template_install_state` (learner-owned) (new).
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** db repos (new); sync registration in `packages/db/src/sync.ts` (extend).
- **Dependencies:** VTB-440, `packages/db/src/sync.ts`.
- **Acceptance:**
  - [ ] An update touches only creator-owned rows (test compares learner rows before and after).
  - [ ] A second device shows the same learner state after sync.
- **Test plan:** unit, handler, integration (two in-memory devices).
- **Sources:** our design. The rule 5 caveat is unverified and must be checked against `packages/db/src/sync.ts` before implementing.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** No direction-specific behavior.

## As built (branch feat/spec-49-visual-template-builder)

Built and tested:

- VTB-420 needs: `computeNeeds` derives what a release asks of the learner device (app version, decks, widgets); the manifest carries `needs`; `checkDeclaredNeeds` rejects a release whose declared needs do not match its content; `checkInstallable` refuses a copy that asks for a newer app. The install route answers 422 `update-the-app`, and `mergeUpdate` refuses with the same code and keeps recipient and mapping.
- VTB-430 publish: `evaluatePublish` (checklist), `dryRunRelease`, `needsLinkConfirmation`, and the `PublishDialog` (checklist, dry run, rights confirmation, second confirmation for link visibility, change-note limit). The signature covers `rightsConfirmedAt`; older manifests without `needs` still verify.
- VTB-440 install: `NeedsList`, `NeedsMapping` (map a content slot to one of the learner's decks, or skip), and the update-the-app callout in `InstallSheet`. The mapping is stored with the install and pruned when a deck goes away.
- Arabic and English strings in lane `l11d-template-publish`.

Not built, still open:

- (Closed in this branch) `rightsConfirmedAt` is stored on the server: migration 717 adds `template_releases.rights_confirmed_at`, set once through `PUT /api/templates/releases`.
- (Closed in this branch) Visibility can change with a later release: `host-publish` takes `visibility`, and widening to link needs `linkConfirmed` or the host answers 409. Subscribers keep their copies when a channel narrows to invite. Not covered by a route test (the 409 path).
- Blueprint mapping offers skip only.
- VTB-332 audio, VTB-421 details page, VTB-300/340 registry and write-import lint tests, and the 5xx, 6xx, 7xx areas were not touched.
- No browser or visual check. DOM tests cover PublishDialog, NeedsMapping and the InstallSheet needs states.
