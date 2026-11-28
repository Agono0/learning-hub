# Obsidian Publish — docs-only research chunk

Area: Obsidian → Publish (fifth and last chunk in the assigned Obsidian series). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:48 EET; not estimated. Several pages returned empty on help.obsidian.md and were fetched from Obsidian's official mirror at obsidian.md/help instead (same "Obsidian Help" content).

| #   | URL                                                                                                               | Status                                                                                                                                          | Measured time                           |
| --- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| P1  | https://obsidian.md/help/publish                                                                                  | Fetched (Introduction to Obsidian Publish)                                                                                                      | 735 ms wall clock, 5-URL batch (P1–P3)  |
| P2  | https://obsidian.md/help/publish/limitations                                                                      | Fetched (Publish limitations)                                                                                                                   | same batch as P1                        |
| P3  | https://obsidian.md/help/publish/collaborate                                                                      | Fetched (Collaborate on a Publish site)                                                                                                         | same batch as P1                        |
| P4  | https://help.obsidian.md/publish/setup                                                                            | Fetched (Set up Obsidian Publish)                                                                                                               | 624 ms wall clock, 5-URL batch (P4–P7)  |
| P5  | https://help.obsidian.md/publish/publish                                                                          | Fetched (Publish your content)                                                                                                                  | same batch as P4                        |
| P6  | https://help.obsidian.md/publish/sites                                                                            | Fetched (Manage sites)                                                                                                                          | same batch as P4                        |
| P7  | https://help.obsidian.md/publish/security                                                                         | Fetched (Security and privacy)                                                                                                                  | same batch as P4                        |
| P8  | https://obsidian.md/help/publish/social-share                                                                     | Fetched (Social media link previews)                                                                                                            | 182 ms wall clock, 5-URL batch (P8–P12) |
| P9  | https://obsidian.md/help/publish/seo                                                                              | Fetched (SEO)                                                                                                                                   | same batch as P8                        |
| P10 | https://obsidian.md/help/publish/permalinks                                                                       | Fetched (Permalinks)                                                                                                                            | same batch as P8                        |
| P11 | https://obsidian.md/help/publish/domains                                                                          | Fetched (Custom domains)                                                                                                                        | same batch as P8                        |
| P12 | https://obsidian.md/help/publish/customize                                                                        | Fetched (Customize your site)                                                                                                                   | same batch as P8                        |
| P13 | https://obsidian.md/help/publish/analytics                                                                        | Fetched (Analytics)                                                                                                                             | 199 ms wall clock, single-URL call      |
| —   | https://help.obsidian.md/publish, /publish/limitations, /publish/collaborate, /publish/social-share, /publish/seo | INACCESSIBLE on help.obsidian.md: CRAWL_EMPTY_CONTENT across two batches (646 ms and 190 ms); all five verified via the obsidian.md/help mirror | see left                                |
| —   | https://help.obsidian.md/publish/publish-your-content, /publish/social-media-link-previews                        | INACCESSIBLE: CRAWL_NOT_FOUND (stale slugs; correct slugs are /publish/publish and /publish/social-share)                                       | part of the 646 ms batch                |
| —   | URL resolution assist: two `web_search` calls                                                                     | succeeded                                                                                                                                       | 261 ms and 424 ms                       |

## 2. What Publish is [V P1]

- A cloud-based hosting service that publishes notes as a wiki, knowledge base, documentation, or digital garden; sites are hosted at `publish.obsidian.md/your-site`. The Obsidian Help site itself runs on Publish, and its vault is public on GitHub. [V P1]
- Requires an Obsidian account and an active Obsidian Publish subscription (subscription is a paid precondition; pricing is not stated on these pages). [V P4, P5]

## 3. Setup flow [V P4]

- Prerequisites: Obsidian account + active Publish subscription; log in under Settings → General → Account; enable the Publish core plugin; open via "Publish: Publish changes..." in the Command palette (desktop/mobile) or a hotkey or the mobile ribbon icon. [V P4]
- Create a site by entering a Site ID, which becomes the URL path (`publish.obsidian.md/<site-id>`); a separate Site name option sets the public name. [V P4, P6]

## 4. Publishing workflow [V P5]

- The "Publish changes" dialog groups notes as NEW (unpublished), CHANGED (modified since last publish), UNCHANGED (published). Select and publish/unpublish/update from there. [V P5]
- Unpublishing removes the note from the site; notes stay in the local vault. [V P5]
- Deleting renamed/removed notes and images is a manual checkbox in the CHANGED step, "not automatically selected for safety". [V P5]
- Linked media from chosen notes is auto-selected to prevent broken links; "Add linked" adds all linked notes; docs advise reviewing the expanded selection. [V P5]
- `publish: true` property auto-includes a note as new or changed; `publish: false` hides it from the publish list. [V P5]
- Folder-level filters: Included folders (auto-select notes and linked images) and Excluded folders (auto-ignore); `publish: true` on a file overrides an excluded folder because it is more specific; Add linked respects exclusions. [V P5]

## 5. Managing sites and site options [V P6]

- Multiple sites per account; the allowed count is set by the subscription. Create, delete (notes stay in the vault), switch, and edit Site ID from the dialog. [V P6]
- General options: Site Name, Homepage File (markdown file as landing page), Logo (must itself be published), Site Collaboration, Custom Domain, Disallow search engine indexing (adds a `robots.txt`). [V P6]
- Appearance: Theme (Light, Dark, Adapt to System) and a visitor-facing Light/Dark toggle. [V P6]
- Reading experience: Show hover preview, Hide page title, Readable line length, Strict line breaks, Stack Pages. [V P6]
- Components: Show navigation, Customize navigation, Show search bar, Show graph view, Show table of contents, Show backlinks. [V P6]
- Other: Passwords; Google Analytics tracking code (custom domain only). [V P6]

## 6. Permalinks and redirects [V P10]

- The `permalink` property renames a note's URL; visits to the original URL redirect to the permalink. [V P10]
- Redirects for moved notes: add an alias containing the OLD note's FULL path (e.g. `alias: Guides/Making friends`) to the destination note; note-name-only aliases work in the local vault but Publish needs the full path; multiple aliases redirect multiple old paths. [V P10]

## 7. Social media link previews [V P8]

- `description` property overrides the auto-generated description in meta/og/twitter tags; `image` or `cover` (identical; use one) sets a preview image via a vault-absolute path (case sensitive) or an external URL, and the image must be uploaded to Publish. [V P8]
- Documented warning: these overridden tags are visible only to web crawlers; browsers are served the unmodified page "for performance". [V P8]

## 8. SEO [V P9]

- Publish sites are "automatically optimized for search engines and social sharing cards"; sitemap at `/sitemap.xml` and RSS feed at `/rss.xml`; search indexing can be disallowed in site options; Google Search Console registration suggested. [V P9]

## 9. Custom domains [V P11]

- Only two documented methods: Cloudflare (Full SSL/TLS mode) or a self-hosted proxy; Obsidian does not provision SSL certificates. Cloudflare is "the only officially supported provider". [V P11]
- Cloudflare setup: CNAME record with target `publish-main.obsidian.md` (no personal sub-URL), proxy status enabled, SSL/TLS mode Full (a Flexible mode causes a redirect loop); www redirect needs a Page Rule plus a second CNAME. In Obsidian, set Custom URL without `www.`. [V P11]
- Proxy setup: proxy a URL path to `https://publish.obsidian.md/serve?url=...` with `proxy_ssl_server_name on` and Host header `publish.obsidian.md`; documented NGINX and Apache examples, including a `$request_uri` variant. [V P11]

## 10. Customization [V P12]

- Static assets published to the site: `publish.css`, `publish.js`, and favicons (`favicon-32.png`, `favicon-32x32.png`, `favicon.ico`, with recommended dimensions up to 196x196). publish.css/js must be in the vault root and don't appear in the file explorer by default; custom JavaScript requires a custom domain. [V P12]
- Community themes: copy the theme CSS from `.obsidian/themes` to the vault root as `publish.css` and publish it; Style Settings do not work on Publish. [V P12]
- Navigation customization: drag to reorder published files/folders, right-click to hide items; unpublished notes never appear in navigation; default order is published order. [V P12]

## 11. Analytics [V P13]

- Requires a custom domain; docs warn to check local law and consent-banner obligations. Google Analytics via the tracking-code field; Google Tag Manager and other providers (Plausible, Fathom examples given) via `publish.js` script injection; troubleshooting note about ad blockers. [V P13]

## 12. Collaboration [V P3]

- Only the site owner needs a Publish subscription; collaborators need only an Obsidian account; invited by email in site options; removable. [V P3]
- Publish does NOT sync published changes between collaborators' vaults; "Use live version" on a change overwrites the local note; the docs recommend Obsidian Sync or git for vault sync. Publishing without syncing risks overwriting collaborators' changes. [V P3]
- Permissions: collaborators can publish new pages, publish changes, and unpublish; only owners configure site options and manage permissions. [V P3]

## 13. Security and privacy [V P7]

- Only the notes you choose are sent to Obsidian's servers; unpublished notes are removed. [V P7]
- Site-wide password protection with multiple named passwords; per-note password protection is explicitly not supported. [V P7]
- By default Publish does not collect visitor data, store cookies, or process personal information; adding analytics makes the owner responsible for GDPR-style compliance. [V P7]
- Hosting is contracted through Cloudflare; servers in San Francisco, CA; network access requires allowing `publish.obsidian.md`, `publish-main.obsidian.md`, and `publish-xx.obsidian.md` (xx = 1–100), with `publish-*.obsidian.md` recommended. [V P7]

## 14. Limitations [V P2]

- Community plugins: minimal support — plugins outputting raw markdown (Waypoint example) work; plugins needing a rendered codeblock (Dataview, Fantasy Statblocks examples) do not. [V P2]
- Graph: basic color customization via publish.css and graph CSS variables; the app's full graph sorting/viewing options are not supported. [V P2]
- Media: not optimized for streaming video or large audio; external hosting recommended; uploads up to 50 MB per file. [V P2]
- PDFs: embedded PDFs may fail or show only the first page on mobile/small screens; external links or downloads suggested. [V P2]
- Search: basic plain-text search with result preference order file names → aliases → header names → plain text; embedded search-result query blocks are not supported. [V P2]

## 15. Overlap notes

- Properties chunk: `publish`, `permalink`, `description`, `image`, `cover` were listed there; this chunk covers their Publish-side behavior. [V P8, P9, P10]
- Search chunk: the embedded-search limitation cross-references the Search page's embed feature. [V P2]
- Sync chunk: this chunk adds only that Publish does not sync vaults between collaborators and recommends Sync/git; Obsidian Sync itself is owned by the sync chunk. [V P3]
- Graph chunk: only the reduced graph customization is new. [V P2]
- Notion chunk 1 / AppFlowy inventory: Notion/AppFlowy web-publishing concepts overlap; this chunk reports Obsidian docs only. [I]

## 16. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): a publish-state record per note (new/changed/unchanged) computed against the last published revision, with explicit unpublish and manual delete confirmation. [I]
- Data model hint (proposal): three selection layers — per-note flag (`publish` boolean), folder include/exclude rules, and link-closure expansion — with the per-note flag winning over folder exclusion. [I]
- Data model hint (proposal): URL slugs per note (`permalink`) plus path-based redirects driven by alias entries holding full old paths. [I]
- Data model hint (proposal): site-level configuration object (name, homepage, theme, component toggles, passwords, analytics code) versioned separately from content. [I]
- Data model hint (proposal): crawler-only metadata overrides (description/image) rendered into head tags. [I]

## 17. Proposed acceptance checks (proposed tests only)

- [ ] Publishing a note with `publish: true` inside an excluded folder still publishes it.
- [ ] Unpublishing removes the page from the site but keeps the local note.
- [ ] "Add linked" selects all linked notes and media, minus excluded folders.
- [ ] A `permalink` value changes the URL and redirects the old one.
- [ ] An alias with a full old path redirects that old URL; a name-only alias does not.
- [ ] A site password gates the whole site; removing it reopens the site.
- [ ] `/sitemap.xml` and `/rss.xml` are served.
- [ ] A collaborator can publish changes but cannot open site options.
- [ ] Files over 50 MB are rejected at upload.
- [ ] An embedded query/search block in a published note does not render results.

## 18. Unknown / not covered

- Pricing, plan tiers, and per-subscription site counts are not stated on these pages. [U]
- Whether publish.css/js size limits, build times, or propagation SLAs exist is not stated. [U]
- The customize page tail (after navigation hiding) was truncated in the fetch at ~4,300 characters per page; anything documented beyond that point is unverified here. [U]
