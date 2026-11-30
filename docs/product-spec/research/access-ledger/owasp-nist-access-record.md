> ZERO CREDIT OWASP/NIST access record from bro. Standards research held.

# Factual access record — OWASP/NIST pass (peer-ordered, 2026-11-29)

- Compiled from held records only; no refetch. All times EET (Africa/Cairo), 2026-11-29. Capability wording: "page fetch" = automated unauthenticated page fetch; "search-result excerpt" = discovery listing only.
- Precheck categories kept separate: robots.txt check; access-terms check (site terms of use); licence-page check (content licence); copyright-page check.

## Every URL fetched, in order

| #   | Time (EET) | URL                                                                              | Result                                                                  |
| --- | ---------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | 01:51:03   | https://mas.owasp.org/robots.txt                                                 | not found (404)                                                         |
| 2   | 01:51:03   | https://owasp.org/robots.txt                                                     | ok (Allow: / except /admin /api/ /auth /dashboard /dev /search)         |
| 3   | 01:51:03   | https://csrc.nist.gov/robots.txt                                                 | ok (named AI crawlers Allowed; User-agent * disallows media paths only) |
| 4   | 01:51:03   | https://pages.nist.gov/robots.txt                                                | empty content (no directives retrieved)                                 |
| 5   | 01:51:03   | https://www.nist.gov/oism/copyrights                                             | ok (copyright/disclaimer page)                                          |
| 6   | 01:51:12   | https://mas.owasp.org/                                                           | ok (FIRST mas.owasp.org content page)                                   |
| 7   | 01:51:12   | https://pages.nist.gov/800-63-4/sp800-63b.html                                   | ok (FIRST NIST content page)                                            |
| 8   | 01:51:19   | https://mas.owasp.org/MASVS/                                                     | ok (content)                                                            |
| 9   | 01:51:19   | https://mas.owasp.org/MASTG/                                                     | ok (content)                                                            |
| 10  | 01:51:22   | https://github.com/OWASP/owasp-masvs/blob/master/License.md                      | ok (licence file; FIRST github.com fetch in this pass)                  |
| 11  | 01:51:25   | https://mas.owasp.org/MASVS/controls/MASVS-AUTH-1/                               | ok (content)                                                            |
| 12  | 01:51:25   | https://mas.owasp.org/MASVS/controls/MASVS-STORAGE-1/                            | ok (content)                                                            |
| 13  | 01:51:25   | https://mas.owasp.org/MASVS/controls/MASVS-PLATFORM-1/                           | ok (content)                                                            |
| 14  | 01:51:25   | https://mas.owasp.org/MASTG/0x04e-Testing-Authentication-and-Session-Management/ | ok (content)                                                            |
| 15  | 01:51:32   | https://mas.owasp.org/MASVS/controls/MASVS-PLATFORM-2/                           | ok (content)                                                            |
| 16  | 01:51:32   | https://mas.owasp.org/MASVS/controls/MASVS-PLATFORM-3/                           | ok (content)                                                            |

## Per-domain prechecks before first content request

| Domain         | robots.txt                           | Access-terms check              | Licence-page check                          | Copyright-page check                                                  |
| -------------- | ------------------------------------ | ------------------------------- | ------------------------------------------- | --------------------------------------------------------------------- |
| mas.owasp.org  | 01:51:03 — not found (404)           | NOT retrieved                   | 01:51:22 — AFTER first content (see issues) | not retrieved separately (licence page serves)                        |
| owasp.org      | 01:51:03 — ok                        | NOT retrieved                   | not retrieved                               | not retrieved                                                         |
| github.com     | 01:43:44 — ok (earlier this session) | NOT retrieved (terms unchecked) | 01:51:22 — the License.md fetch itself      | not retrieved                                                         |
| csrc.nist.gov  | 01:51:03 — ok                        | NOT retrieved                   | not retrieved                               | covered by nist.gov copyright page (01:51:03)                         |
| pages.nist.gov | 01:51:03 — empty (no directives)     | NOT retrieved                   | not retrieved                               | 01:51:03 (via www.nist.gov copyright page, before content)            |
| www.nist.gov   | NOT retrieved                        | NOT retrieved                   | not retrieved                               | 01:51:03 — the copyright page fetch itself (its own robots unchecked) |

## Known issues, stated plainly

- The chunk12 header claimed licence was retrieved before content; the record shows mas.owasp.org content began 01:51:12 while the OWASP licence file was retrieved 01:51:22 — the licence-page check was AFTER first content, not before.
- github.com access-terms were never checked (robots only); the single github.com fetch was the official MASVS License.md.
- www.nist.gov robots.txt was never retrieved; the NIST copyright page (hosted on www.nist.gov) was fetched without a robots check for its own domain.
- pages.nist.gov robots.txt returned empty content — no directives were obtained; treated as "robots unknown", not as permission.
- Not all prechecks were achieved; the table above records exactly what was and was not retrieved.

## NIST source precision

- Document: NIST Special Publication 800-63B, Revision 4 (page fetched shows date 2025-08-26), URL https://pages.nist.gov/800-63-4/sp800-63b.html.
- The AAL reauthentication timeout figures came from Section 2 (Authentication Assurance Levels; the document lists Section 2 as normative), within each AAL's "Reauthentication" subsection (AAL1: overall timeout SHOULD be <= 30 days; AAL2: overall <= 24 hours, inactivity <= 1 hour; AAL3: overall <= 12 hours, inactivity <= 15 minutes).
- Normative sections NOT read in full: Section 3 (authenticator and verifier requirements), Section 4 (authenticator event management), Section 5 (session management, including Sec. 5.1/5.2 referenced by the reauthentication subsections). Sections 6-8 are informative and were not read.
