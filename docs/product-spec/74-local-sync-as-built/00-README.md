# 74 Local sync, as built (index)

Read at `origin/main` `26a792f0` (after #490, the LAN transport and merge slice; before #489, the session route and panel session UI). Folder 26 holds the intent (DISC and LSYN ids). This folder records only what is merged and runs today, with real paths, real constants and the test that pins each rule. Anything not merged is listed as NOT BUILT in `04-transport-and-merge.md` (LSA-405) so no one builds on a part that does not exist.

Prefix: LSA (local sync as built). Every entry carries `Status: AS BUILT` or `Status: NOT BUILT`.

| File                            | Entries            | Covers                                                                              |
| ------------------------------- | ------------------ | ----------------------------------------------------------------------------------- |
| 01-pairing-and-trusted-peers.md | LSA-101 to LSA-106 | pairing code, pairing route, trust helpers, trusted_peers, peers route, access seam |
| 02-session-core-and-errors.md   | LSA-201 to LSA-204 | session state machine, registry, error catalog, retry and stage policy              |
| 03-wire-chunks-manifest.md      | LSA-301 to LSA-304 | wire error frames, chunk rules, splitting, session manifest                         |
| 04-transport-and-merge.md       | LSA-401 to LSA-405 | host policy gate, LanTransport, merge adapter, db binding, NOT BUILT                |

Verification note: every line was read in source at the commit above. Test names quoted are the `it(...)` titles in the named files. Nothing was run to write these entries; where an acceptance box is `[x]`, a named test exists and CI ran it on main, and where it is `[ ]`, no test pins the rule yet.
