# GitHub issue tracker

Issues and specs live in GitHub Issues for `veljkoi/join10plus`.
Use `gh` from this checkout. Before creating the first issue of a session,
verify the target with `gh repo view --json nameWithOwner`. Use
`--repo veljkoi/join10plus` to select the repository explicitly if needed.

## Issue operations

- To publish a spec or ticket, run `gh issue create --title "<title>" --body-file <file>`.
- To fetch a ticket, run `gh issue view <number> --json number,title,body,labels,comments`.
- To list tickets, run `gh issue list --state open --json number,title,body,labels,comments`.
  Use `--label` or change `--state` as needed.
- To add or remove a label, use `gh issue edit <number> --add-label "<label>"`
  or `gh issue edit <number> --remove-label "<label>"`.
- To comment, write the message to a file and run `gh issue comment <number> --body-file <file>`.
- To close an issue with an explanation, post the comment first, then run `gh issue close <number>`.

## Sub-issues and blockers

- Add a sub-issue with `gh issue edit <parent> --add-sub-issue <child>`.
  On older versions of `gh`, use `gh api --method POST repos/veljkoi/join10plus/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>`.
  If the repository cannot use sub-issues, add `Part of #<parent>` to the child body.
- Set blockers with `gh issue edit <child> --add-blocked-by <blocker>`.
  On older versions of `gh`, use `gh api --method POST repos/veljkoi/join10plus/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`.
  Get a ticket's database ID with `gh api repos/veljkoi/join10plus/issues/<number> --jq .id`.
  If dependencies are unavailable, list the blockers in a `Blocked by: #<number>` line.
- A ticket is unblocked when every blocker is closed. For native dependencies,
  read the open blocker count with
  `gh api repos/veljkoi/join10plus/issues/<number> --jq .issue_dependencies_summary.blocked_by`.

## Pull requests as a triage surface

**PRs as a request surface: no.**

If this flag is set to `yes`, use `gh pr view`, `gh pr diff`, `gh pr comment`,
`gh pr edit`, and `gh pr close` to triage external PRs. Issues and PRs share
one number space. Resolve an ambiguous number with `gh pr view <number>`
and fall back to `gh issue view <number>`.

## Wayfinding

- Create one map issue with the `wayfinder:map` label. Keep notes, decisions,
  and open questions in the map body.
- Add tickets as sub-issues, or use a task list in the map body when
  sub-issues are unavailable. Label each ticket `wayfinder:<type>`, where
  `<type>` is `research`, `prototype`, `grilling`, or `task`.
- In map order, take the first open ticket with no assignee or open blockers.
  Claim it with `gh issue edit <number> --add-assignee @me`.
- To resolve a ticket, post the answer, close the issue, and add a short
  summary and link under `## Decisions so far` in the map.
