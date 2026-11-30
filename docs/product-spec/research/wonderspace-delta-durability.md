> ZERO FEATURE CREDIT: bookkeeping and unresolved questions only, not evidence of the behavior of the product.

# Wonderspace gap 2 delta — Durability, Restore and Sync

Single-product finding: WonderSpace only. Docs-only; sources retrieved 29 Nov 2026. This replaces
the 274-line G2 chunk, which is superseded. Labels: `[V]` verified in a cited source, `[U]` unknown,
`[INF]` proposal.

Scope of every negative here: the vendor's 14-post archive, the terms, the privacy policy and the
pricing page, retrieved 29 Nov 2026.

## 1. Already covered elsewhere — zero credit

| Mechanic                                                                      | Where it is already documented   | Gap-2 status                                  |
| ----------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------- |
| Auto-archive after a set delay, and unarchive from session history            | chunk 01 §3.6                    | Documented; reversible state change only      |
| Recovery of an interrupted running session (Data Recovery Safeguard, premium) | chunk 01 §3.8                    | Documented; checkpoint prompt, not history    |
| `Edit Logged Time` / FocusGuard v2, premium beta                              | chunk 01 §3.4                    | Documented; pre-commit edit, no prior version |
| `Cloud Sync Between Devices` (Unlimited) vs `No Cloud Sync` (Free)            | chunk 06 §A-03.1, chunk 05 §E-01 | Sold, behaviour unstated                      |
| Streak repair bought with wonder coins                                        | chunk 05 §E-03                   | Documented; restores a derived number         |

None of those sources describes a version history, a trash area, a general undo, or a conflict
policy. So there is no new feature semantics in this gap, only contract semantics.

## 2. New: what the contracts actually promise about data

These are contractual statements, not runtime behaviour, and none of them is in chunk 06, which
covered eligibility, registration, purchases and cancellation only.

`[V]` Terms and Conditions, last updated 19 Oct 2023, §18 Term and termination
(`https://www.wonderspace.app/terms`):
"WE MAY TERMINATE YOUR USE OR PARTICIPATION IN THE SERVICES OR DELETE YOUR ACCOUNT AND ANY CONTENT
OR INFORMATION THAT YOU POSTED AT ANY TIME, WITHOUT WARNING, IN OUR SOLE DISCRETION."
A spec cannot promise a restore window after account deletion on the strength of this document.

`[V]` Same document, §15 Services management:
the operator reserves the right to "remove from the Services or otherwise disable all files and
content that are excessive in size or are in any way burdensome to our systems".
Server-side retention is best-effort by contract, so a local copy is the only durable one.

`[V]` Same document, §19 Modifications and interruptions:
"You agree that we have no liability whatsoever for any loss, damage, or inconvenience caused by
your inability to access or use the Services during any downtime or discontinuance of the Services."
and "Nothing in these Legal Terms will be construed to obligate us to maintain and support the
Services."
No uptime, backup or recovery commitment exists.

`[V]` Same document, §16 Privacy policy:
the services "are hosted in Singapore", and use from another region transfers data there. Relevant
only because a restore or export promise may carry a jurisdiction.

`[V]` Privacy Policy, last updated 11 Dec 2023 (`https://www.wonderspace.app/privacy`):
"The Company will retain Your Personal Data only for as long as is necessary for the purposes set
out in this Privacy Policy." No period is given.
"Our Service may give You the ability to delete certain information about You from within the
Service." Deletion is also offered by contacting support: "request access to, correct, or delete
any personal information that You have provided to Us."
No export format, backup frequency or post-deletion retention period is stated.

The one check that follows from these, not already proposed elsewhere:

- [ ] Account deletion states what is removed, what is retained and for how long, before the person
      confirms; no claim of restore is made after confirmation.

## 3. Unresolved (all `[U]`)

- **Restore after delete.** No trash, bin or restore surface in the reviewed corpus; whether a
  deleted session or task can be recovered is unobserved.
- **Offline writes.** No offline mode or write queue is documented. Live themes and music are
  third-party embeds (chunk 02 §B-04, chunk 03 §C-07), so those surfaces cannot work offline; the
  timer's behaviour under network loss is unknown.
- **Two-device conflict.** Sync is a paid tier line with no behaviour stated; the product documents
  no shared editing surface, so the conflict model is one person's own devices, unresolved.
- **Export.** Not named in the terms, the privacy policy or any post.

## Sources

Retrieved 29 Nov 2026: `https://www.wonderspace.app/terms` (19 Oct 2023, §15, §16, §18, §19);
`https://www.wonderspace.app/privacy` (11 Dec 2023, retention and deletion);
`https://wonderspace.beehiiv.com/p/feature-update-new-stats-chart-focus-safeguard-and-archiving-options-v3-1-1`
(27 Jan 2025, archive and recovery); `https://wonderspace.beehiiv.com/p/oh-damn-i-forgot-to-stop-my-focus-timer`
(20 Jun 2025, `Edit Logged Time`); `https://www.wonderspace.app/pricing` (sync tier line, quoted via
chunk 06 §A-03.1 because the fetch returned a compressed body).
