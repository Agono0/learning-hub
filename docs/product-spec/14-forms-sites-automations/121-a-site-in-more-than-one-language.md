# 14.121 A site in more than one language

Header: repo read at branch head `0c5f790a` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the published site that speaks two or more languages: pages gain counterparts, visitors switch, and nothing pretends a translation exists when it does not. Multi-language forms are `23-a-form-in-more-than-one-language.md` (MLT-001's family); site publishing is `04-public-sites-and-wikis.md` (SIT-001's family); per-language navigation is `11-site-navigation-search-and-redirects.md` rule 5.

Read in the tree before writing:

- `11-site-navigation-search-and-redirects.md` (`site_nav_items` already carries `language`, so the nav model assumes this file's pages)

### MSL-001 A site declares its languages, and each page names its language and its counterpart

- **Parent / sub-features:** SIT-001's family.
- **What it does:** The owner declares the site's languages (one primary); a page belongs to one language and may link to its counterpart page in another, and the published site offers a switcher in the languages' own names.
- **Rules and edge cases:**
  - 1. A page has exactly one language; a bilingual page is two pages linked as counterparts, because a half-and-half page serves neither reader (39's print rule states the same for forms).
  - 2. The switcher lists only languages the current page actually has a counterpart in, and a page without a counterpart shows the other language greyed with "not yet available," because a switcher that dumps the visitor on the site's home page in the other language loses their place and pretends otherwise.
  - 3. The primary language is the fallback for missing content: a visitor following a link to a page that exists only in the primary sees it in the primary, with no redirect games, because the honest version of "we lack this in your language" is the page we have.
  - 4. Slugs stay ASCII and per-language (04's rule), so the Arabic counterpart has its own readable URL, and the two are separate pages in the sitemap (11's family) with the counterpart link recorded.
  - 5. Search (11's family) matches within the visitor's current language first and offers other-language hits under a labelled group, because a mixed-results list serves a bilingual visitor and confuses a monolingual one.
  - 6. Direction follows the page's language (CCS-001's stance): the switcher, nav and content mirror as one unit, never piecemeal.
  - 7. A test covers the counterpart switch, the greyed unavailable state and the primary fallback.
- **Data:** `site_pages` gains `language` and `counterpartPageId` in a new migration `0111_site_page_languages`.
- **API and events:** none new; the publish path carries the fields.
- **UI:** the page-settings language row and counterpart picker; the visitor switcher.
- **Repo placement:** the site render (`apps/web`, `edit`), the migration with the others.
- **Dependencies:** SIT-001's family; 11's family; CCS-001's stance.
- **Acceptance:**
  - [ ] Switching keeps the visitor on the counterpart; missing counterparts read honestly; the primary is the fallback.
- **Test plan:** the three cases.
- **Sources:** our design.
- **Baseline:** `[~]` nav items carry `language`; pages do not.
- **Arabic and RTL:** the switcher mirrors and lists languages in their own names (Arabic listed as العربية).

### MSL-002 Untranslated pages never hide: the owner sees the gap list

- **Parent / sub-features:** MSL-001.
- **What it does:** The site's settings show a translation-gap list: pages with no counterpart, per language, so a two-language site stays honestly two-language instead of drifting into a half-Arabic site no one noticed.
- **Rules and edge cases:**
  - 1. The list is per language pair and counts only published pages, because drafts in progress are not a gap a visitor can fall into.
  - 2. A page the owner marks "no translation needed" (a photo page, a map) leaves the list with its mark, because some pages are languageless and the list exists to serve the owner, not to nag.
  - 3. A test covers the gap list and the no-translation mark.
- **Data:** `site_pages` gains `noTranslationNeeded` in the same migration `0111_site_page_languages`.
- **API and events:** none.
- **UI:** the gap list in site settings.
- **Repo placement:** with MSL-001.
- **Dependencies:** MSL-001.
- **Acceptance:**
  - [ ] The gap list is accurate and dismissible per page with a mark.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the list localizes.
