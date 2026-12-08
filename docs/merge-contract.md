# The merge contract

What a pull request needs before it lands on `main`, and what the merge step will and will not do. Written down because the rules kept living in messages between agents, and a lane's operating context does not survive a restart.

## The closure line

Every pull request carries a closure line before it lands. It names the head it applies to and it does not hide what was actually run.

- A run on a different tree is acceptable **if it says so**. The same run presented as if it were the head is not.
- When the check cannot run, saying so is the line: "types unproven for this file's closure", with the reason. Honesty about what ran is the rule; a green result is not required.
- A pull request that is silent about checks, or that names a different sha than the head being landed, does not land.
- The line may live in the body or in any comment. Where it lives does not matter; what it says does.

The merge comment records which checks the pull request **claimed**. It never implies the merger ran them. The merging box has no `bun`, no `node_modules` and 1 GB of RAM, so no closure check runs there.

## Identity is the address, not the display name

A lane commits as `Abdelrhman Mohamed <100796146+Agono0@users.noreply.github.com>`. A commit belongs to the owner when its author address is `100796146+Agono0@users.noreply.github.com` or `Agono0@users.noreply.github.com`, checked over `merge-base(main, head)..head`. Acceptance is by address, not by name: the display name is free, and any name on an owner address is the owner's commit and passes. A sandbox address (`agent@instinct.com`, `agent@instinct.local`, `noreply@instinct.invalid`) is a wrong address and is refused, whatever name sits on it.

Commits are composed locally with all four identity variables set. Nothing is merged through the GitHub API: an API squash takes no author and inherits the account's commit identity.

## One pull request, one decision

A merge step handles one pull request at a time. A batch that keeps going after a failure lands the rest on a tree nobody checked.

## Land and close are one step

Landing and closing are one step, not two. A pull request left open after its commit is on `main` is a land that has not happened: the next reader sees an open pull request, assumes the work is outstanding, and either re-lands it or routes it to a lane that no longer exists. Both have happened here - #6280 sat open for hours after `cd40e159b` put all ten of its files on `main`, and it is the same mechanism that left 139 pull requests with no readable wrapper.

So the close is part of the land, in the same action, against the sha that was pushed. If the close fails, the land is not finished.

## Branches belong to the lane that wrote them

The merge step never rebases, re-cuts, or adds commits to another lane's branch. When a pull request cannot land as it stands, the refusal names the pull request, the branch, the lane, and the files that conflict, and the lane does the work.

Generated files are the same rule: a collision in a generated file goes back for a rebase and a generator run. It is never resolved by hand, because a hand-resolved generated file is a new change pretending to be an old one.

## When a merge is a no-op

A pull request whose content already reached `main` by another route merges to nothing. It is closed with this sentence, and the reason it is written this way is that a no-op is a fact about content, not a failure:

> the merge is a no-op against main, so the content is main's; the commit is not an ancestor, which is why this is recorded as landed-by-content rather than by squash sha

## What never lands

- The glass dashboard drafts #6272 and #6273. The frames were rejected; they stay for review only.
- #6267 and #6268, which are other lanes' drafts.

## The invisible-pull-request signature

A pull ref that resolves (`git ls-remote origin refs/pull/N/head`) while the pull request object returns 404 to the repository owner's own token was created by an account whose objects the owner cannot see. Those are not opened, commented on, or landed. The number is reported, and the work is recovered from the ref by rebuilding the branch with the owner's identity - never by rewriting the original.

## A closure line whose head has moved

A closure line names the head it was measured on. When the branch is rebased or re-cut after the run and the head sha changes, the line still applies if every file it covered is byte-identical at both heads - the same blob sha, quoted with the line. That is a fact a reader can check, and it is not an old run presented as a new one. If any covered file changed, was added, or the tree differs in any other way, the line needs a new run at the new head.

`Types unproven for this file's closure` is the line when the check cannot run, and it is a statement about that file, not a licence to land. It is acceptable only where another owner already covers the file's closure. A new `.tsx` under a tsconfig that includes `**/*.tsx` is inside every lane's closure, so an unproven one there waits for a run, and splitting it out is not a way around it when the file is what verifies the change.

## Prettier is red on main, and that is the cheaper state

`prettier --check` reports dirty files on `main` in work that is already merged, and a blanket reformat now would conflict with almost every open branch. So the debt is deferred: it is one style-only pull request, made after the draft queue drains, and the cost is one rebase pass instead of a conflict in every branch that touches those files. Until then the red is expected and is not evidence about the branch being read.
