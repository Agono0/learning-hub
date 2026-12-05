# iOS Lockdown Mode device pass

One pass per release (PLAT-028 rule 4). The rules behind this checklist live in
`packages/core/src/platform-lockdown` (PLAT-028, PLAT-875); this page is the matrix the device run
fills in.

## Before the pass

- Device: an iPhone with Lockdown Mode switched on (Settings > Privacy & Security > Lockdown Mode).
- Build: the release candidate for the version being shipped.
- Keep a second, unlocked device on the same build to compare behaviour side by side.

## Matrix

| Check                                                | Unlocked                 | Lockdown Mode                                        | Pass |
| ---------------------------------------------------- | ------------------------ | ---------------------------------------------------- | ---- |
| Notes open, edit and save                            |                          |                                                      |      |
| Review session starts and grades a card              |                          |                                                      |      |
| Today loads with the due queue                       |                          |                                                      |      |
| Study plan generation                                | works                    | degraded, explained                                  |      |
| Nearby sync discovery                                | finds a peer             | asks for permission first, then degrades with a note |      |
| Background sync                                      | runs in the background   | may wait for the app to open, explained              |      |
| Push reminders                                       | arrive in the background | may arrive only in the app, explained                |      |
| Degradation copy is localized (EN, AR)               |                          |                                                      |      |
| No feature disappears without a note                 |                          |                                                      |      |
| No data lost across the pass (notes, review history) |                          |                                                      |      |

## Rules the pass verifies

1. Core flows never depend on just-in-time compilation, so Lockdown Mode leaves them working
   (PLAT-028 rule 1).
2. A feature that cannot run fails visibly with an explanation and never as data loss
   (PLAT-028 rule 2).
3. Local discovery still asks for its privilege prompt; Lockdown Mode does not remove the need to
   ask (PLAT-028 rule 3, DISC-026).
4. Local sync behaviour under Lockdown is documented and tested (PLAT-875 rule 2).
5. Turning Lockdown Mode off brings the affected features back without a relaunch
   (PLAT-875 rule 4).

## Recording the result

- [ ] Attach the completed matrix to the release checklist for the version.
- [ ] File anything that degraded silently, lost data, or showed an error-level message as a bug
      against PLAT-028.
- [ ] Note any capability that the pass settles from `unknown` to `available` or `disabled`, and
      update `MODE_CAPABILITIES` in the module.
