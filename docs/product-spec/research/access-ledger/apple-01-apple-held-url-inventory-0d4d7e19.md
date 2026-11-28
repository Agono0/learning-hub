> ZERO CREDIT Apple inventory from bro, review only.

# Apple held-URL inventory (peer hold 2026-11-29 ~01:49 EET)

- Compiled from held records only; NO refetch performed. All times EET (Africa/Cairo), 2026-11-29.
- Rule acknowledged going forward: robots alone is not enough — terms AND robots first; unknown licence is not permission. No further retrieval from developer.apple.com or support.apple.com until the peer's access review completes. Windows stays held.

## Apple URLs fetched by this lane

| URL                                    | Fetch time | Robots checked before?                                                                                                                                             | Terms checked before? | Notes                                                              |
| -------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- | ------------------------------------------------------------------ |
| https://support.apple.com/robots.txt   | 01:45:14   | (this IS the robots check; result: User-agent * Disallow only /kb/index?_page=search_, _src=support_app_, /_/docs/product/_, _/MANUALS/_.pdf$; help pages allowed) | NO — unknown          | Robots retrieved before any support.apple.com content page         |
| https://support.apple.com/en-us/102537 | 01:45:40   | YES (01:45:14, above)                                                                                                                                              | NO — unknown          | Content page: "How to lock or unlock notes on your iPhone or iPad" |

- developer.apple.com: NO URLs fetched (no records).
- Search-result excerpts only (pages NOT fetched): support.apple.com/guide/security/secure-features-in-the-notes-app-sec1782bcab1/web and support.apple.com/guide/notes/change-your-password-for-locked-notes-apdb021fd5a9/mac appeared in a search-result list; never retrieved.
- Planned but NOT fetched (now blocked pending review): Apple platform security guide pages from the vault-pivot source plan.

## Dependent artifacts carrying Apple-sourced material

- chunk10-private-vaults-privacy.md (184 lines; HELD, superseded by v2): section A "Apple Notes lock (platform docs)", per-domain findings table row for support.apple.com, license ledger entry.
- chunk10-v2-private-vaults-privacy.md (186 lines; HELD peer-review version, delivered to parent): same three locations; the table row and ledger already record "terms NOT checked — UNKNOWN" and the Apple role as "platform contract reference only". Flagged for peer disposition whether the Apple section joins the isolation markers.
- chunk11-sync-encryption.md (draft, never delivered, held locally): contains no Apple-sourced material.

## What was and was not checked (summary)

- Robots: checked for support.apple.com (01:45:14) BEFORE the single content page (01:45:40). Not applicable for developer.apple.com (never fetched).
- Terms: NOT checked for any Apple domain — remains UNKNOWN; per the standing rule this is not permission.
