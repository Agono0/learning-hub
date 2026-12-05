# 09.185 The raid screen and launch

Repo facts checked at commit 37105ab by reading apps/web/app/online/page.tsx lines 455 to 700 and the web raids route. The worker side is in COL-1400 to COL-1465.

### COL-1880 Launching a raid from the web side

- **Parent / sub-features:** parent COL-1400, children COL-1880.1 to COL-1880.2
- **What it does:** States the web route that starts a raid.
- **Rules and edge cases:**
  1. The route takes a boss key of 1 to 40 characters, default chronos.
  2. It asks the online server to create the raid with a 5 second limit.
  3. A good reply gives ok, offline false, the raid id, the raid or null, the socket address, the member id and alias.
  4. Any failure, including a non success reply, gives ok with offline true and the reason worker-unreachable.
  5. No assertion or signature is sent; the raid join is by id and alias only.
  6. The server reply is read without a shape check.
- **Data:** none.
- **API and events:** /api/online/raids and the raid socket.
- **UI:** raid screen.
- **Repo placement:** `apps/web/src/server/handlers/online/raids/route.ts`
- **Dependencies:** COL-1400
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the route is read in full.', '[x] no signing import is in the route.']
- **Arabic and RTL:** [x] apps/web/src/server/handlers/online/raids/route.ts read in full.

### COL-1881 The offline raid simulation

- **Parent / sub-features:** parent COL-1400, children COL-1881.1 to COL-1881.2
- **What it does:** States what the page does when the server is unreachable.
- **Rules and edge cases:**
  1. The page builds a local raid with the boss at 3 times its base health and a party health of 400.
  2. The status starts as fighting and the only member is the member (alias You when none).
  3. The first log line says it is an offline simulation and tells how to start the worker.
  4. The screen subtitle says OFFLINE SIMULATION.
  5. Nothing is sent to anyone and nothing is saved.
  6. The simulation is the same when the route returns offline or no raid id or socket address.
- **Data:** none.
- **API and events:** /api/online/raids and the raid socket.
- **UI:** raid screen.
- **Repo placement:** `apps/web/app/online/page.tsx`
- **Dependencies:** COL-1400
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the offline branch is read.', '[x] the label shows in the subtitle.']
- **Arabic and RTL:** [x] page lines 455 to 700 read.

### COL-1882 A live raid

- **Parent / sub-features:** parent COL-1400, children COL-1882.1 to COL-1882.2
- **What it does:** States the live start.
- **Rules and edge cases:**
  1. A socket opens to the given address and on every open sends a join with the member id and alias (usr_self and You when there is no identity).
  2. Until the first frame the page shows a seed: the server raid if given, else the boss at 2 times its base health, party health 500, status waiting.
  3. A state frame replaces the seed only when it has a boss health value.
  4. A previous raid socket is closed when a new raid starts.
  5. The subtitle says LIVE.
  6. The seed uses 2 times, the offline case 3 times, and the boss chips show 3 times.
- **Data:** none.
- **API and events:** /api/online/raids and the raid socket.
- **UI:** raid screen.
- **Repo placement:** `apps/web/app/online/page.tsx`
- **Dependencies:** COL-1400
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the live branch is read.', '[x] the 2 and 3 multipliers are in code.']
- **Arabic and RTL:** [x] page lines 506 to 540 read.

### COL-1883 Dealing damage

- **Parent / sub-features:** parent COL-1400, children COL-1883.1 to COL-1883.2
- **What it does:** States the strike button.
- **Rules and edge cases:**
  1. The button shows only while the status is fighting.
  2. In a live raid it sends an attack with damage 10 plus the smaller of 40 and twice the length of the member id.
  3. The damage depends on the id length, not on cards reviewed, although the text says each reviewed card deals damage.
  4. In the offline case the damage is random from 15 to 39 and the boss health stops at 0.
  5. Offline victory is set when the health reaches 0 and adds a victory line to the log.
  6. The offline log keeps the latest 20 lines.
- **Data:** none.
- **API and events:** /api/online/raids and the raid socket.
- **UI:** raid screen.
- **Repo placement:** `apps/web/app/online/page.tsx`
- **Dependencies:** COL-1400
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] both branches are read.', '[x] the page text and the code differ.']
- **Arabic and RTL:** [x] handleSyncPartyDamage read.

### COL-1884 Ending a raid

- **Parent / sub-features:** parent COL-1400, children COL-1884.1 to COL-1884.2
- **What it does:** States what End Raid does.
- **Rules and edge cases:**
  1. End Raid clears the raid from the screen.
  2. It does not close the live socket, so the socket stays open and keeps the member in the raid.
  3. The raid section has no cleanup on leaving the page, so the socket also outlives the section.
  4. Starting another raid closes the old socket first.
  5. The member cannot rejoin the same raid from this screen.
  6. Closing the socket on end and on unmount is proposed.
- **Data:** none.
- **API and events:** /api/online/raids and the raid socket.
- **UI:** raid screen.
- **Repo placement:** `apps/web/app/online/page.tsx`
- **Dependencies:** COL-1400
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the handler is only a state reset.', '[x] no effect cleanup is in the section.']
- **Arabic and RTL:** [x] page lines 455 to 700 read; the effect search was done by reading, not by tool.

### COL-1885 What the raid screen shows

- **Parent / sub-features:** parent COL-1400, children COL-1885.1 to COL-1885.2
- **What it does:** States the display.
- **Rules and edge cases:**
  1. The status badge is green for victory, red for defeat and the accent color for any other status.
  2. Both health bars guard against a zero maximum.
  3. The boss bar is always titled Colossus Boss HP, whatever boss was picked.
  4. Each member shows the alias label and plus damage.
  5. The combat log scrolls at a height of 9 rem and shows every line it holds.
  6. The pick list shows each boss with its title and its health at 3 times.
- **Data:** none.
- **API and events:** /api/online/raids and the raid socket.
- **UI:** raid screen.
- **Repo placement:** `apps/web/app/online/page.tsx`
- **Dependencies:** COL-1400
- **Acceptance:**
  - [ ] Rules match the code read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the render is read.', '[x] the fixed title is in code.']
- **Arabic and RTL:** [x] page render read.
