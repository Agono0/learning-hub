# F20 and F22: paired sessions and moving a running session. A decision, not a build

Written for slice S13 of the section 2 plan (board #2065, area 4). Repo checked at a12d4177 plus this slice. Nothing in this note is built, and neither feature has code behind it.

**Status.** Not decided. This is a decision only the owner can make, stated the way the board's own table states one: the two readings, what each costs, and why it is not a lane's call.

| decision                                                                                                                                                                            | where                                                       | why it is not ours                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The realtime path for paired sessions (F20) and for moving a session (F22): the study-room worker, deployed and extended, or no worker and an HTTP path in the web app's own server | AMB-2901 to AMB-2907 (`partner/*`, `resume/device-move.ts`) | The worker reading puts a deployed service, its secrets and its bill under two features that today need none. The HTTP reading gives up a live connection and adds a table. Either one changes what the product runs. |

## What is true in the tree

- The only realtime object is `StudyRoom` in `apps/worker/src/study-room.ts`: seats, a queue, presence by heartbeat, chat and an authoritative `SharedTimer`. It has no frame for a presence state, a session or a device.
- `apps/worker/wrangler.toml` has the `STUDY_ROOM` Durable Object binding and its migration commented out ("crash-reporter-only mode"). As committed, no deploy of this worker can run a room. The room routes read a server URL from the database with a built-in default (`getDefaultOnlineServer`), and nothing in the repo shows that default answering. The `/online` page already says so when the worker is unreachable.
- There is no sync transport: no channel a person's two devices share, and no stored "this session is running" fact on the server. A session lives in one browser tab and in `localStorage`.
- `partner/*` has seven modules and `resume/device-move.ts` one, with no reader. The rules are written (pairing confirmed by both, three facts on the wire, a fixed shared second, one neutral early-end line, a move that is not a copy). The surface and the transport are not.

## Reading 1: the study-room worker, deployed and extended

**F20.** A two-seat room carries exactly `running`, `ended` and `plannedEnd`. Pairing is a room code both people hold, and "workspace membership is the only route in" is a check made before the join assertion is issued.

**F22.** A person-scoped room of one: the second device joins the same channel, the first publishes `movedSession` (timer position, subject, break rhythm), the second acknowledges, and only then does the first stop and say it moved.

**Costs.**

- A deployed worker: the `STUDY_ROOM` binding and its migration enabled, the join-assertion audience and signing secret set, `npm run worker:deploy` run for real, and a server URL the web app reads. Today the binding is off, and nothing in the repo shows the other three in place.
- New frames in the room object with the same validation the host frames get: a three-field presence frame (F20) and a handoff frame with an acknowledgement (F22). A frame that carries a fourth field is refused, which is what rule 3 of AMB-2902 needs.
- A workspace-membership check in the join path (F20), and a per-person room that no one else can join (F22). The room code model has neither.
- An owner's recurring cost: a Durable Object, logs and a secret to rotate, for two features.
- Live: the other person's start and the move are seen within a second.

**What the worker would have to be.** Deployed and reachable from the browser; the binding on; the audience and secret set; an answer to "what happens when it is down" that is not a second session (the person's own session never waits on it); and a worker test for each new frame, in the same place the host-frame tests live. Until then both features describe a service that does not run.

## Reading 2: no worker, an HTTP path in the web app's own server

**F20.** The pair is a row: two members, a planned end, a started-at. Each device polls (or the page holds a server-sent stream) and reads three facts.

**F22.** The running session is stored once, as a row the first device writes on start and either device reads. A move writes the new owner; the old device finds it is no longer the owner on its next read and stops with the one line.

**Costs.**

- A table and a migration (`packages/db/src/migrations/index.ts` is a shared file; the slice that builds this asks for the edit).
- Not live. The shared second and the "within a second" reading of AMB-2902 become "within a poll", and a device that is offline for a minute can count a session the other has taken, so a move needs a version number and a refusal on a stale write.
- No new service to run. The server already answers the sessions routes, so the cost is code and rows, not a deploy.
- A two-device race that needs a rule: two devices both claiming a session. The row's version decides, and the loser says one line.

**What the transport would have to be.** A stored active-session row with an owner and a version; a read the page can make every few seconds without a visible cost; and a signed-in identity on both devices, since the row belongs to a person. Pairing across two people adds a membership check and the three-fact limit, enforced in the route, not in the page.

## What each reading gives up

|                              | Reading 1 (worker)                          | Reading 2 (HTTP)                                        |
| ---------------------------- | ------------------------------------------- | ------------------------------------------------------- |
| Time to see the other person | about a second                              | one poll                                                |
| New things to run            | a deployed worker with secrets              | none                                                    |
| New data                     | none in the app database                    | a table and a migration                                 |
| F20 and F22 share one thing  | the realtime channel                        | the stored session row                                  |
| If the service is down       | both features say so, sessions keep running | both features degrade to a poll that fails the same way |
| Cost of being wrong          | a deploy that nobody keeps up               | a feature that feels slow                               |

## What this slice did instead

S13 built only what the tree supports: the room timer on `/rooms/[code]` (F21, client half), the room id on the session record, and a `/focus` room control that never names a room the person is not in. The room timer was written against a stubbed socket. It was not run against a deployed worker, because none exists in the repo, and "a person in a room sees the same timer as everyone else within a second" is a claim about that worker, not about the client.

## Recommended order, once decided

1. Decide the reading. If it is Reading 1, enable the binding and deploy first, and run the F21 manual two-browser check before F20 or F22 starts.
2. F22 before F20 if Reading 2 is chosen: one active-session row serves both, and the move is the smaller rule set.
3. Keep this note open in the issue until the transport lands, so neither feature is quietly dropped.
