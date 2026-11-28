---
name: release-pr
description: Release a pull request to production — merge the PR into master, wait 5 minutes, then run the Deploy to Production workflow (which also runs e2e tests against https://bitwisecmd.com). Use only when the user explicitly invokes /release-pr.
argument-hint: "<pr-number>"
disable-model-invocation: true
---

# Release PR

Invoking this skill is the user's explicit authorization to merge the given PR and deploy it to production. It does not authorize anything else (no force pushes, no merging other PRs, no skipping failed checks).

The PR number is in `$ARGUMENTS`. If it is empty, check whether the current branch has an open PR:

```bash
gh pr view --json number,title,state,headRefName,url
```

If that returns an `OPEN` PR, release that PR and name it (number and title) before you start. If the current branch has no PR, or its PR is not open, list open PRs with `gh pr list --base master` and ask which one to release. Do not guess, and do not treat an answer that names no PR as a choice.

Stop at the first failure and report what failed, with links and log excerpts. Never retry a deploy on your own, and never re-merge or revert without asking.

## 1. Pre-flight checks

```bash
gh pr view <pr> --json number,title,state,baseRefName,mergeable,mergeStateStatus,isDraft,url
gh pr checks <pr>
```

Stop and report if any of these hold:
- the PR is not `OPEN`, is a draft, or its base is not `master`;
- `mergeable` is `CONFLICTING`;
- any check failed. If checks are still running, wait with `gh pr checks <pr> --watch` first.

## 2. Merge

```bash
gh pr merge <pr> --merge --delete-branch
```

Use a merge commit unless the user asked for squash or rebase. If the merge is blocked (for example by branch protection), stop and report. Do not use `--admin`.

Record the merge commit: `gh pr view <pr> --json mergeCommit -q .mergeCommit.oid`.

## 3. Wait 5 minutes

Wait 5 minutes before deploying, so the push to `master` and its `pr-ci.yml` run have time to settle. Foreground `sleep` is blocked, so run `sleep 300` with `run_in_background: true` and continue when its completion notification arrives. Do not poll.

After the wait, confirm `master` is at or past the merge commit:

```bash
git fetch origin master && git merge-base --is-ancestor <merge-sha> origin/master && echo ok
```

## 4. Deploy

```bash
gh workflow run deploy-to-production.yml --ref master
```

Find the run it created (it can take a few seconds to appear; the newest `workflow_dispatch` run created after the trigger time):

```bash
gh run list --workflow deploy-to-production.yml --limit 1 --json databaseId,status,createdAt,headSha,url
```

Check that its `headSha` matches `origin/master`, then watch it:

```bash
gh run watch <run-id> --exit-status
```

This workflow builds, runs unit tests and e2e against the build, publishes to `gh-pages`, waits until bitwisecmd.com serves the new commit hash, and then runs e2e against production. On failure, get details with `gh run view <run-id> --log-failed` and `gh run download <run-id> -n e2e-results-build` (or `-n e2e-results-prod`).

The production e2e tests run inside this workflow, so a successful run means the release is verified. Do not run `manual-e2e.yml` separately.

## 5. Report

Give a short summary with links:
- PR merged: number, title, merge commit SHA;
- deploy run: URL and result, including whether the production e2e step passed.

If any step failed, say which one, what you found, and that the release stopped there.
