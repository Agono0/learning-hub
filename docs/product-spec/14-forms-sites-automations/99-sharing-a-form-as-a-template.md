# 14.99 Sharing a form as a template

Header: repo read at branch head `007f66b7` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the link that lets another workspace copy one of our forms as their own: what the copy carries and what it never carries. The built-in gallery is `73-starting-a-form-from-a-template.md` (FTG-001); copying inside a workspace is FFM-008; duplicating a site is `97-duplicating-a-published-site.md` (SDU-001).

Read in the tree before writing:

- the form payload shape behind FFM-001

### FSH-001 A share-template link copies the form's structure into the recipient's workspace, never its data

- **Parent / sub-features:** FFM-008. Children FSH-001.1 (the link), FSH-001.2 (the copy).
- **What it does:** An owner creates a link that opens a preview of the form's structure with a "use this template" action; using it copies fields, settings and theme into a new form the recipient owns.
- **Rules and edge cases:**
  - 1. The copy carries fields in order, their settings, the logic stubs the form supports, the theme (FBR-001) and the welcome screen (WSC-001); responses, the inbox, analytics, and the response event history never copy.
  - 2. Hidden fields with prefilled values (HDF-001) copy with their keys but not their values, because a prefilled tracking code is the owner's data.
  - 3. Internal field notes (IFN-001) do not copy, because they are the owner's private annotations; calculated fields (CLC-001) copy with their formulas, which reference field keys the copy preserves.
  - 4. The recipient must be signed in and chooses the target workspace; the copy lands unpublished there, per the form-creation defaults.
  - 5. The link can be revoked, and revocation blocks new copies without touching copies already made, because a made copy is the recipient's form.
  - 6. The preview shows the form as a respondent would see it but cannot be submitted, because a template link that collects responses is a data leak wearing a share button.
  - 7. The copy records "from a shared template" in its own history, with no link back to the source's workspace, because the source's identity is not the recipient's business beyond the credit the owner chose to show.
  - 8. A form on a paid-tier feature can be shared; a recipient on a lower tier gets the copy with the feature locked and a note, per the plan-limit refusal discipline (ENT-003's family), never a silent downgrade of the fields.
  - 9. The link is off by default and creating it is an owner's act; a form containing a terms-acceptance field (CNS-001) asks for an extra confirmation, because legal text in a template travels.
  - 10. The original's later edits never propagate; the copy is independent from the moment it lands, like FFM-008's copies.
- **Data:** `form_template_shares(form_id, token, created_by, created_at, revoked_at)` (`new`, migration placeholder 084); the copy is a normal form row.
- **API and events:** create, revoke and use routes (`new`); a `form.template_used` event on the source for the owner's awareness, carrying no recipient identity beyond the count.
- **UI:** Share as template under the form's share menu; the preview page with the use action; the source form's share screen lists uses as a count.
- **Repo placement:** the copy routine reuses FFM-008's clone path (`new` wrapper); the preview reuses the respondent renderer in a no-submit mode.
- **Dependencies:** FFM-008; FBR-001; WSC-001; HDF-001; IFN-001; CLC-001; CNS-001; ENT-003's family.
- **Acceptance:**
  - [ ] The copy carries structure and theme, never responses, notes or hidden-field values.
  - [ ] The preview cannot be submitted and revocation blocks only new copies.
  - [ ] The tier rule refuses silently downgrading fields.
- **Test plan:** a structure-only copy test; a revoked-link test; a no-submit preview test; a tier-lock test.
- **Sources:** our design; the pattern is the familiar "make a copy" link, with the data boundary stated.
- **Baseline:** [ ] verify FFM-008's clone path is reusable across workspaces before wrapping it.
- **Arabic and RTL:** the preview page renders in the viewer's locale; an Arabic form keeps its RTL layout in the preview.
