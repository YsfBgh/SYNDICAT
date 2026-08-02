# Azure DevOps — Push & PR Workflow (Runbook)

Documentation of the exact steps used to push a change to the Azure DevOps repo
and open a Pull Request for review by CodingAssist.

- **Remote name:** `azure`
- **Remote URL:** `https://dev.azure.com/softwareilisi/CodingAssist-PFE-Demo/_git/SYNDICAT`
- **Target branch:** `main`
- **Last task:** rename app `<title>` in `client/index.html`, branch `renamtestv2`, open PR → `main`

---

## 0. One-time setup (already done)

```bash
# Add Azure as a second remote (GitHub stays as 'origin')
git remote add azure https://dev.azure.com/softwareilisi/CodingAssist-PFE-Demo/_git/SYNDICAT
git remote -v                 # verify
```
Authentication uses **Git Credential Manager** (a browser popup the first time).
Credentials are cached afterwards.

---

## 1. Why we used a git *worktree*

The main working directory sits on branch `CCS-13-initial-setup` with **unrelated
uncommitted files** (Eclipse `.classpath/.project/.settings`, `.claude/settings.local.json`).
Those files do **not** exist on `main`, so a normal `git switch main` is **blocked**
(git refuses to overwrite/delete uncommitted changes).

A **worktree** is a second, isolated checkout of the same repo on a different branch.
It lets us build a clean PR branch off `main` **without touching** the messy working dir.

---

## 2. The exact steps for the SyndicHub rename PR

```bash
# 2.1 Always start from the latest remote main (repo is shared & moves fast)
git fetch azure
git show azure/main:client/index.html | grep -i "<title>"   # check current title

# 2.2 Create branch 'renamtestv2' off the LATEST main, in an isolated worktree
#     -B resets the branch if it already exists
git worktree add --force -B renamtestv2 /path/to/temp/worktree azure/main

# 2.3 Make the change inside the worktree, then review it
cd /path/to/temp/worktree
sed -i 's/SyndicRubio - Gestion de Syndic/SyndicHub - Gestion de Syndic/' client/index.html
git diff -- client/index.html         # confirm exactly one line changed

# 2.4 Stage + commit (staging area -> local repo snapshot)
git add client/index.html
git commit -m "Rename app title to SyndicHub"

# 2.5 Push the branch to Azure
#     --force-with-lease because we rebuilt the branch on a newer base
#     (safe: it's OUR feature branch, not main)
git push azure renamtestv2 --force-with-lease

# 2.6 Verify it's a clean 1-commit diff vs main
git log --oneline azure/main..renamtestv2      # expect exactly 1 commit
git diff --stat azure/main renamtestv2         # expect only client/index.html

# 2.7 Clean up the worktree (the branch stays; only the temp checkout is removed)
cd /path/to/main/repo
git worktree remove /path/to/temp/worktree --force
```

Resulting commit: `c321cec Rename app title to SyndicHub`.

---

## 3. Open the Pull Request (so CodingAssist reviews it)

Azure CLI (`az`) is **not installed**, so use the web UI. Direct link:

```
https://dev.azure.com/softwareilisi/CodingAssist-PFE-Demo/_git/SYNDICAT/pullrequestcreate?sourceRef=renamtestv2&targetRef=main
```

Or manually: **Repos -> Pull requests -> New pull request**,
Source = `renamtestv2`, Target = `main` -> **Create**.

Then:
1. Wait for **CodingAssist** to post its automated review (Overview + Files tabs).
2. Click **Complete** to merge into `main` (choose merge / squash as desired).

> The **merge to `main` happens here, via the PR**. This is how PRs 24–26 were merged
> in this repo, and it's what triggers CodingAssist. Merging locally with git would
> bypass the review.

---

## 4. Important gotcha we hit: a diverged / shared `main`

This repo is an **active, shared demo**. While we worked, `main` advanced with real
merged work (PR 24, 25, 26, a "test change") and new branches appeared
(`feature/rename-syndicati`, `test`, `praxiom-webhook-check`).

Symptoms and rules learned:

| Symptom | Meaning | Correct response |
|---------|---------|------------------|
| `! [rejected] main -> main (fetch first)` | Remote `main` has commits you lack | `git fetch azure` and rebuild your branch on top of `azure/main` — **never** force-push `main` |
| `warning: no common commits` | Unrelated histories | Only relevant when seeding a brand-new empty repo |
| Branch is "behind" main | It was cut from an old `main` | Recreate it off the latest `main` (`-B <branch> azure/main`) |

**Rule:** force-pushing your **own feature branch** is fine; force-pushing **`main`**
is destructive (it deletes others' merged commits). We never force-pushed `main`.

---

## 5. Reusable everyday template (when your working dir is CLEAN)

No worktree needed if `git status` is clean:

```bash
git switch main && git pull azure main       # start from latest
git switch -c my-branch                       # new branch
# ...edit files...
git add <files>
git commit -m "describe change"
git push azure my-branch
# open the PR in the browser
```

---

## 6. Git mental model (reference)

```
Working Dir  --git add-->  Staging Area  --git commit-->  Local Repo  --git push-->  Remote (Azure)
 (you edit)                 ("the index")                  (.git history)             (shared)
```

- `git status` — what changed / what's staged (run constantly)
- `git diff` / `git diff --staged` — unstaged / staged changes
- `git log --oneline` — history
- `git fetch` — download remote state WITHOUT changing your files
- `git pull` = `git fetch` + `git merge`
