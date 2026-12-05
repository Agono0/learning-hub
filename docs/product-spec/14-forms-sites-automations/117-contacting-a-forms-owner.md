# 14.117 Contacting a form's owner

Header: repo read at branch head `705a9c7a` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the only sanctioned door from a respondent to the owner: an optional contact link the platform relays, so a question about a form never requires the owner to publish an address. The privacy line that names the owner as the data's recipient is `03-form-publishing-and-responses.md`'s family; the closed page where this link also matters is FRS-008.4's family; the respondent metadata stance is `110-what-a-response-records-about-its-respondent.md` (RRM-001).

Read in the tree before writing:

- `03-form-publishing-and-responses.md` (FRS-001's consent block) for what the respondent already learns

### CFO-001 An owner may offer a contact link, and the platform relays the message without revealing either address

- **Parent / sub-features:** FRS-001's surfaces. Children CFO-001.1 (the link), CFO-001.2 (the relay).
- **What it does:** The form's settings gain a contact toggle; when on, the form's footer and its closed page offer "contact the organizer", which opens a small message form; the platform delivers the message to the owner and routes the owner's reply back, with neither side's address exposed.
- **Rules and edge cases:**
  - 1. Off is the default, because an owner who publishes a poll for strangers has not volunteered for their inbox.
  - 2. The message form asks for the respondent's reply address and the message, states that the platform relays both to the owner, and collects nothing else, per RRM-001's minimization stance.
  - 3. The relay delivers to the owner's account address with the respondent's address as reply-to, never displaying the owner's address, because the owner's address is theirs to give.
  - 4. The owner's reply goes straight to the respondent's address from their own mail, at which point the addresses are the two people's own business, because the platform's job is the introduction, not the correspondence.
  - 5. The relay is rate-limited per respondent address and per form with stated ceilings, and an abusive message follows the platform's ordinary abuse lane, because a contact door must not become a harassment hose with our name on the envelope.
  - 6. The link never appears on a form whose workspace is suspended (19's family) or whose owner is deactivated, because a door to nobody is worse than no door; the toggle's state page says when the link is suppressed and why.
  - 7. Messages through the relay are not shown to other workspace members and never join the responses inbox, because a question about the form is not a response to it.
  - 8. A test sends through the relay and asserts the owner receives it with the respondent's reply-to and neither side sees the other's platform address beyond the reply path.
- **Data:** relayed messages are delivered and not retained beyond the delivery record (`new` row with sender, form, date; the body is not stored, stated).
- **API and events:** `POST /api/forms/:id/contact` (`new`, rate-limited); a `form.contact.relayed` audit event (PRM-040), content-free.
- **UI:** the toggle in settings; the footer link; the small message form.
- **Repo placement:** the relay route beside the submit route (`new`); the message form in `apps/web` (`new`).
- **Dependencies:** FRS-001's family; RRM-001; 19's family; PRM-040.
- **Acceptance:**
  - [ ] Off by default; relayed without address exposure; rate-limited; suppressed when the owner is unreachable.
  - [ ] Messages never enter the responses inbox; the body is not retained.
- **Test plan:** the relay test; a suppression test; a rate-limit test.
- **Sources:** our design; relayed contact is ordinary marketplace practice applied to forms.
- **Baseline:** [ ] verify the outbound mail lane can set a reply-to per message.
- **Arabic and RTL:** the link label and the message form localize fully; the relayed mail carries the sender's text untouched with a localized header.

### CFO-002 The toggle's help names what the owner is signing up for

- **Parent / sub-features:** CFO-001.
- **What it does:** The settings copy states, in one line, that messages arrive at the owner's account address with the respondent able to reply, so enabling is an informed act.
- **Rules and edge cases:**
  - 1. The line names the volume honestly ("anyone with the link can write to you"), because surprises here end in the toggle being flipped and the feature dying of its own modesty.
  - 2. The line links to the abuse lane's own page, because naming the recourse is part of the offer.
- **Data:** none.
- **API and events:** none.
- **UI:** the help line.
- **Repo placement:** the copy with CFO-001's settings.
- **Dependencies:** CFO-001.
- **Acceptance:**
  - [ ] The line is present and plain.
- **Test plan:** a copy-presence test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the line localizes.
