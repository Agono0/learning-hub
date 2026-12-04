# Capture capability audit

Generated from `CAPABILITY_AUDIT` in `packages/core/src/capture/access/audit.ts` (CPA-008).
Do not edit by hand: `apps/extension/tests/capability-audit-doc.test.ts` compares this file with
the module and with `apps/extension/src/manifest.json`, and fails when they disagree or when a
manifest permission has no row.

| Capability                            | Kind       | What uses it                                        | What is lost without it                                 | Removable | Remove by                                  |
| ------------------------------------- | ---------- | --------------------------------------------------- | ------------------------------------------------------- | --------- | ------------------------------------------ |
| `storage`                             | permission | Pairing, site list and settings                     | Nothing is remembered between sessions.                 | no        | n/a                                        |
| `alarms`                              | permission | Scheduled blocking rule refresh                     | Blocking rules stop refreshing.                         | no        | n/a                                        |
| `contextMenus`                        | permission | The two capture menu items                          | Capture is reachable only from the popup.               | no        | n/a                                        |
| `tabs`                                | permission | The tab title and address at clip time              | A command cannot read the active tab address.           | no        | n/a                                        |
| `declarativeNetRequest`               | permission | Focus lock blocking rules                           | Focus lock stops blocking sites.                        | yes       | when site access narrows to activeTab      |
| `declarativeNetRequestWithHostAccess` | permission | Request rules for our own app origin                | The app origin rules need a broader grant.              | yes       | when the rules move to our own origin only |
| `scripting`                           | permission | Reading the selected text of a page for a flashcard | Flashcards from a selection lose tables and code lines. | no        | n/a                                        |
| `webNavigation`                       | permission | Recording a blocked visit for friction capture      | Blocked visits are not recorded.                        | no        | n/a                                        |
| `http:default`                        | native     | Talking to the local app on loopback                | The extension cannot reach the local app.               | yes       | when the shell narrows to loopback only    |
| `fs:allow-write-file`                 | native     | Saving a file the user chose                        | The save flow cannot write the file.                    | no        | n/a                                        |
