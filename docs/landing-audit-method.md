# Auditing a landing: is what merged what the pull request claimed?

A pull request closing as "merged" is not evidence that its change reached main. The squash can
land empty, land part of the branch, or land with the branch's files plus something else. This is
how to tell, in the order that settles a doubt fastest.

Written 2026-12-06, from an audit of 57 landings on this repo during one push.

## The five-minute check

For the landed commit `S` and its pull request `N`:

```bash
git diff --numstat S^1 S        # what actually landed, per file
git diff --shortstat S^1 S      # the totals
curl -s -H "Authorization: token $T" \
  "https://api.github.com/repos/OWNER/REPO/pulls/N" \
  | jq '{additions, deletions, changed_files, merged, merge_commit_sha}'
```

Compare `changed_files`, additions and deletions. Equal is not the end of it: also compare the
per-file list, because the totals can match while the files do not.

## Five things that look wrong and are not

### 1. A landed diff smaller than the pull request's claim is not a partial landing

GitHub counts a pull request's `additions` and `deletions` against its **merge base**, not against
main as it stands when the squash lands. If another pull request put the same lines on main first,
those lines are already there, and the squash has less left to apply. The landed diff is then
legitimately smaller, and the missing lines are not missing - they arrived earlier.

Real case: a pull request claiming `+89 -13` landed as `+83 -12`, all of the difference in one file.
Every line the pull request added was present in the landed file. Nothing was dropped.

### 2. A file the pull request claims, absent from the landed diff, may already be on main

Same cause, one file at a time. Confirm it by comparing the landed tree to the pull request's head
for that path:

```bash
git fetch origin refs/pull/N/head:refs/remotes/prh/N
git diff --stat S refs/remotes/prh/N -- path/to/file
```

Empty output means the landed commit already carries the pull request's version of that file.

### 3. The files API returns 100 per page

`GET /pulls/N/files` stops at 100 files by default. A pull request with 127 files returns 127 in
`changed_files` but only 100 in the list, and the other 27 then look like files that landed without
being claimed. Page it, or compare file **sets** rather than list lengths:

```bash
git diff --name-only S^1 S | sort > landed.txt
git diff --name-only $(git merge-base refs/remotes/prh/N S^1) refs/remotes/prh/N | sort > claimed.txt
comm -23 landed.txt claimed.txt   # only landed
comm -13 landed.txt claimed.txt   # only claimed
```

Real case: a 127-file pull request looked like 27 unclaimed files. It was the page size.

### 4. A landed file that differs from the pull request's head is not necessarily a lost change

Main moves under a branch. If another pull request edited the same file between this branch's base
and its merge, the squash result carries main's newer content, so `git diff S prh/N -- file` is not
empty even when this branch's change landed intact.

### 5. The compare API's `main...head` measures main, not the branch

`GET /compare/main...head` answers "what does main have that this branch lacks". That is the right
call for `behind_by` and the wrong call for size, because everything main gained since the merge base
is counted as a deletion on the branch. A small branch then reads as enormous.

Real case, 2026-12-08: a two-commit branch changing 22 files, `+241 -188` against its merge base,
reported 7,411 files and 769,892 deletions through this call. Nothing was wrong with the branch. It was
1,611 commits behind.

Two measurements, two different questions:

- `GET /compare/main...head` -> `behind_by`: how far main has moved since the branch's base. It is a
  distance, and it decides whether the branch needs a rebase before its files are trusted.
- `git diff $(git merge-base main <head>) <head> --shortstat`: what the branch itself changes. This is
  the only number to quote as a branch's size, and the only one to read when deciding whether the
  branch is worth starting.

Quote the second as a branch's size, always. Quoting the first as a size makes a two-commit branch look
like a wrecked one and costs whoever reads it the time to find out.

## The check that actually settles it

Ask whether the pull request's own added lines are present in the landed tree. That answers
"did the merge keep this change" directly, without depending on how the counts were computed.

```bash
git diff $(git merge-base refs/remotes/prh/N S^1) refs/remotes/prh/N -- path/to/file \
  | grep '^+' | grep -v '^+++' | sed 's/^+//' > added.txt
git show S:path/to/file > landed.txt
while IFS= read -r line; do
  [ -z "$(printf '%s' "$line" | tr -d '[:space:]')" ] && continue
  grep -Fqx -- "$line" landed.txt || echo "MISSING: $line"
done < added.txt
```

`missing_count=0` means the change is in the landed tree. Any `MISSING` line is a real partial
landing and worth reporting by name.

## The two failure modes worth checking by name

### An empty squash merge that closes a pull request as merged

The pull request shows `merged: true` with a merge commit, and that commit changes nothing: main
already held a newer version of the same file, so the squash had nothing left to apply. The
"merged" badge then reports work that did not happen.

Check: `git diff --numstat S^1 S` returns nothing while the pull request claims additions.

Real case: #3775 landed as an empty commit for exactly this reason and closed as merged having
changed nothing.

### A landed file set that exceeds the claim

More files landed than the pull request claims. Either the branch carried unrelated work, or the
squash pulled something else in. Report the extra paths by name; this is the one shape that is
almost never accounting drift.

## What to report

Only the mismatches, each with the pull request number, the landed sha, and claimed versus landed
file count and line totals - plus one count of clean landings. A list of every good landing buries
the one that went wrong.

## After the push: the ancestry check, whatever the exit message said

`scripts/land.mjs` pushes the squash commit to `main` and only then comments and closes the pull
request. The commit reaches `main` before either of those steps, so a failure after the push
(`fetch failed`, a 502 from the API, a killed process) reports a landing that happened as a landing
that did not. A lane that believes it re-lands work that is already on main, and the pull request
stays open with its content on main, which is a trap for the next lane that picks it up.

So the exit message is not the result. This is:

```bash
git fetch origin main
git merge-base --is-ancestor <sha> origin/main && echo landed
```

Run it after every `land.mjs` run, whatever it printed, including a run that looks like it failed.
If the sha is an ancestor of a freshly fetched `origin/main`, the landing succeeded: post
`ahmed: landed <sha>` on the pull request and close it yourself. Do not run the lander again.

The sha to test is the one the lander printed, never your branch head. The lander squashes, so the
commit on main is a new object with the same tree: `git merge-base --is-ancestor <branch head>
origin/main` returns false for every landing that succeeded, and a lane that tests its head reads a
successful landing as a failure. If the run was killed before it printed anything, find the commit by
its subject instead: `git log origin/main --oneline --grep='(<pull request number>)'`.

Two landings on 2026-12-07 show both halves. #6276 landed as `a21e67f5d` and its post-merge step
died with `fetch failed`, so it stayed open with its file byte-identical to main until the ancestry
check closed it. #6330 landed as `cb3c5d99d` and its own post-merge step died on a `ReferenceError`
in the patch it was landing, which is the same gap from the other side: the code that reports the
result was the code under test.

### Fetch before every run, not just after

A lander read before `git fetch` is a lander that does not know main moved. `77791b084` landed red
that way: the run gated a tree against a stale base, passed, and the post-landing checks it skipped
were the ones that would have caught the manifest it did not regenerate. `land.mjs` refuses on a
moved `origin/main` now, but the refusal is only as good as the fetch that preceded it.

### A pull request that is open with its content on main

Before working an open pull request, check whether main already carries it:

```bash
git fetch origin <branch>
git diff --quiet origin/<branch> origin/main -- <the files the pull request changes> && echo already-on-main
```

Empty output means main holds the branch's version of every file it touches. The pull request is
then either landed (its number appears in a commit subject on main: `git log origin/main --grep='(N)'`)
or superseded by another lane's copy of the same fix. Close it with the evidence either way; do not
land a second copy and do not leave it open for someone else to work.
