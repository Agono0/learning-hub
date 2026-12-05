# 14.95 The form's browser tab

Header: repo read at branch head `94339805` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what a respondent's browser chrome shows for a live form: the tab title and the favicon. Link previews are `91-the-forms-link-preview.md` (OGP-001); branding is `89-a-forms-own-branding.md` (FBR-001); the platform mark rule is `04-public-sites-and-wikis.md` (SIT-004).

Read in the tree before writing:

- `apps/forms-renderer/` for the document head the renderer emits

### FVI-001 The tab title is the form's title, and the favicon follows the branding tier

- **Parent / sub-features:** FRS-004. Children FVI-001.1 (title), FVI-001.2 (icon).
- **What it does:** A live form's browser tab shows the form's title as the document title and an icon chosen by the branding tier, so a respondent with twenty tabs can find the form again.
- **Rules and edge cases:**
  - 1. The tab title is the form's public title, updated when the owner renames the form, and never the internal name or the form id, because the tab is the respondent's handle on the page.
  - 2. While a required question is unanswered and invalid, the title stays the form's title; the tab never carries validation nagging, because a nagging tab title is spam in the browser chrome.
  - 3. The favicon is the workspace icon (WIC-001) on paid branding, the platform mark otherwise (SIT-004's rule), and never a per-form upload, because one more image field per form is not worth its abuse surface.
  - 4. The icon is served in the sizes browsers ask for, generated once per workspace and cached, because favicon requests are the most re-requested asset on any public page.
  - 5. A form without a title yet (draft previewed) shows the platform name, never an empty tab.
  - 6. In an embed, the form does not touch the host page's title or icon; the embed frame keeps its own document head (EMB-001).
  - 7. The title is escaped on render, because a title is owner-supplied text in the document head.
  - 8. The tab title is not the SEO title; search metadata is the link preview family's (OGP-001), and the two never diverge in a way that would mislead a sharer.
- **Data:** none new; the workspace icon comes from WIC-001's storage.
- **API and events:** none.
- **UI:** nothing to configure beyond the existing title and workspace icon; the renderer emits the head.
- **Repo placement:** the document head in `apps/forms-renderer/` (`new` partial); icon generation in the asset pipeline (`new`).
- **Dependencies:** WIC-001; SIT-004; FBR-001 for the tier; EMB-001 for the embed case; OGP-001 for the metadata boundary.
- **Acceptance:**
  - [ ] The tab title is the public form title, escaped, with the stated fallbacks.
  - [ ] The favicon follows the branding tier with no per-form upload.
  - [ ] Embeds never touch the host's chrome.
- **Test plan:** a title-render test with hostile characters; a tier-switch icon test; an embed-isolation test.
- **Sources:** our design; SIT-004 and WIC-001 own the marks.
- **Baseline:** [ ] verify the renderer currently emits a static head so this replaces one known place.
- **Arabic and RTL:** an Arabic form title renders in the tab as-is; browsers handle the direction, and no marker characters are added.
