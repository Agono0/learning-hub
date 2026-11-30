# Read saved Journal history

Choose History on the Journal page. Browse one local calendar month at a time,
then select a recorded day to read its saved small wins, gratitude and worry
text. History is read-only: it never edits a past day, initializes today's form,
awards rewards or calls the saving, AI or card endpoints.

Previous/next, a month picker and Current month navigate calendar months. Future
months are not offered. Each request uses the existing Journal range GET for
that month's inclusive first/last dates, including leap years. No entire-history
prefetch or new API/service is introduced. Refresh month re-reads that month.

Search loaded month reflections searches small wins, gratitude and worry text
only within that month. It is not whole-history search and does not load older
months automatically. Counts describe recorded entries, not productivity or a
mental-health assessment. Missing mood is shown as Not recorded, never zero.

Worry text starts hidden on each selected day. Reveal is display-only, not
encryption, access control or protection against page inspection. The loaded
response contains the saved field, and search matches can reveal its presence.
Selecting a different day or leaving History resets the reveal state. AI insight
text is not presented by this view and no AI request is made.

History does not copy saved text into Daily Entry or reset its in-memory unsaved
text. Normal page navigation/process loss remains subject to the existing daily
editor's behavior; History adds no autosave or recovery copy. No saved reveal or
filter preference, export, sharing or notification is added.

Loading, failed load/retry, empty month, no search matches and selected day are
separate states. Scope-keyed requests cannot paint an older month's result over
a newer month. A selected day outside the loaded/search result is not rendered.

## Verification

Pure tests cover local calendar boundaries, century leap rules, year stepping,
invalid/future month clamp, loaded-month search and selection identity. Actual
Journal page browser fixtures capture requests and forbid writes, AI/card calls
while browsing history. Tests cover slow month changes, errors/retry, empty and
no-match states, worry reveal reset and preservation of today's unsaved text.
Fixture UI tests do not prove live persistence or privacy encryption.
