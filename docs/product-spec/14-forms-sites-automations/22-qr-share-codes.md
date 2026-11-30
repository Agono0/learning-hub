# 14.22 QR share codes

Header: repo read at branch head `dd8654fe` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the small square that gets a phone from paper to a published form or site: generating it, printing it, and what it encodes. Publishing is `03-form-publishing-and-responses.md` (FRS-001) and `04-public-sites-and-wikis.md` (SIT-001); share previews are SIT-006.

Read in the tree before writing:

- No QR or share-asset row exists in `packages/db/src/schema.ts`; a code is generated on demand from the public URL, so the only stored state is the download count if the owner asks for it, marked `[ ]` new.
- FRS-001 owns the submit link itself; this file owns only the code that encodes it, and it states that the code is just the URL in another shape, with no tracking inside.
- SIT-006 owns what a link preview says when the URL is shared; the QR code changes nothing about the URL, so nothing there changes.

### QRC-001 A QR code is the public URL, nothing else, generated on demand

- **Parent / sub-features:** root of 14.22. Children QRC-002 (the printable sheet), QRC-003 (when the URL changes).
- **What it does:** The publish screen offers a QR code for the form or site's public URL, generated on demand, encoding exactly the URL a visitor would type.
- **Rules and edge cases:**
  - 1. The code encodes the public URL and nothing more: no tracking parameter, no campaign tag, no per-print identifier, because a code that phones home is a tracker wearing a shortcut's clothes.
  - 2. The code is generated when the owner asks for it, from the current public URL, and it is shown on the publish screen next to the link itself (FRS-001).
  - 3. The code is offered in a stated set of sizes and two formats, a screen format and a print format, and each download names the form or site and the date in its filename (XAR-004's filename rule applies here too).
  - 4. The error-correction level is stated and chosen so the code still scans when printed small; the choice is stated on the screen in one line.
  - 5. A closed form's code still encodes the URL, and scanning it lands on the closed page (FRS-008), so a printed poster never strands a visitor on a raw error.
  - 6. A test generates a code and asserts the decoded payload is byte-identical to the public URL.
  - 7. A test closes the form and asserts a scan lands on the stated closed page.
  - 8. A test downloads each size and format and asserts the filename carries the name and date.
- **Data:** none new beyond an optional download counter (`new`).
- **API and events:** `GET /api/forms/:id/qr`, `GET /api/sites/:id/qr` (`new`). No events.
- **UI:** the QR block on the publish screen.
- **Repo placement:** web route (`new`), core `packages/core/src/share/qr.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-001, SIT-001, XAR-004.
- **Acceptance:**
  - [ ] The payload is the URL, byte-identical, with nothing added.
  - [ ] Stated sizes and two formats with named files.
  - [ ] The error-correction choice is stated.
  - [ ] A closed form's code lands on the closed page.
- **Test plan:** a payload test; a closed-form test; a filename test; a small-print scan test.
- **Sources:** our design.
- **Baseline:** `[ ]` no QR route exists.
- **Arabic and RTL:** The block's labels are translated; the code itself is direction-free.

### QRC-002 The printable sheet carries the code, the URL in words, and the form's name

- **Parent / sub-features:** QRC-001. Children QRC-002.1 (the sheet), QRC-002.2 (the plain-URL line).
- **What it does:** The owner can print a small sheet with the code, the URL written out for people who cannot scan, and the form or site's name, so a poster stands on its own.
- **Rules and edge cases:**
  - 1. The sheet shows the code large enough to scan at arm's length, the full URL printed under it in the URL's own script, and the form or site name, in a stated set of page sizes.
  - 2. An optional one-line instruction can be added by the owner, and it prints in the owner's language; nothing else is customisable, because the sheet is a utility, not a design surface.
  - 3. The sheet states the date it was printed in the footer, so an old poster can be told from a new one when a form is re-run.
  - 4. The sheet is generated as a print-ready page in the browser, with the same keep-together rules any printed page gets; no separate document format is involved.
  - 5. A test prints the sheet and asserts the code, the URL text, the name and the date all render.
  - 6. A test adds an instruction line and asserts it prints in the owner's language.
- **Data:** none new.
- **API and events:** part of QRC-001's routes. No events.
- **UI:** the print-sheet action and the sheet.
- **Repo placement:** web route (`new`), print stylesheet (`new`), tests (`new`).
- **Dependencies:** QRC-001.
- **Acceptance:**
  - [ ] Code, written URL and name all print.
  - [ ] One optional instruction line in the owner's language.
  - [ ] The print date is in the footer.
- **Test plan:** a render test; an instruction test; a scan test of the printed size.
- **Sources:** our design.
- **Baseline:** `[ ]` no sheet exists.
- **Arabic and RTL:** The sheet mirrors; the URL stays left-to-right; the instruction keeps its own direction.

### QRC-003 When the URL changes, old codes break loudly and the owner is told before it happens

- **Parent / sub-features:** QRC-001. Children QRC-003.1 (the warning), QRC-003.2 (the broken scan).
- **What it does:** Any action that changes the public URL, such as editing a slug or moving a custom domain (SDO-001), warns that printed codes will stop working, and a scan of an old code lands on a stated page, not a void.
- **Rules and edge cases:**
  - 1. Every screen that can change the public URL states that existing printed QR codes will break, before the change is confirmed, because a poster on a wall cannot be edited.
  - 2. Where a redirect is possible, the old URL redirects (the redirects entry in `11-site-navigation-search-and-redirects.md`, NAV-001), and a scan keeps working; where no redirect applies, the old URL answers with a stated page naming the form or site and saying the link changed.
  - 3. The publish screen shows the current code and the URL side by side at all times, so a mismatch between a printed poster and the live code is checkable in one glance.
  - 4. Re-downloading the code after a URL change produces the new code with the new date in the filename, so old and new downloads cannot be confused.
  - 5. A test changes the slug and asserts the warning appeared before the change and the old URL's stated page renders.
  - 6. A test sets a redirect and asserts an old code still scans through to the form.
  - 7. A test re-downloads after the change and asserts the new filename's date differs.
- **Data:** none new.
- **API and events:** part of the URL-changing routes. Events `share.url.changed` carries a `printed_codes_warned` flag.
- **UI:** the warning and the side-by-side code and URL.
- **Repo placement:** web routes (`new`), tests (`new`).
- **Dependencies:** QRC-001, NAV-001, SDO-001, FRS-008.
- **Acceptance:**
  - [ ] Every URL change warns about printed codes first.
  - [ ] A redirect keeps old codes working; otherwise a stated page answers.
  - [ ] Code and URL are always shown side by side.
  - [ ] Re-downloads are dated so old and new cannot mix.
- **Test plan:** a warning test; a redirect test; a no-redirect page test; a filename test.
- **Sources:** our design.
- **Baseline:** `[ ]` no change handling exists.
- **Arabic and RTL:** The warning and the stated page are translated.
