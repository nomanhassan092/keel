---
domain: engine
surface: scripts
tests: scripts/**/*.test.mjs
---

# Engine

`scripts/keel.mjs` — the single-file, dependency-free engine behind every command
the skills run. Backfilled 2026-08-27 from reading the code: the repo had **zero
tests**, so nothing here starts `[x]`. Every node describes behaviour that already
exists; closing one means a test that has been seen to fail for the right reason
(mutation-witnessed, since these pass on their first run).

Ranked by what breaks if it is wrong: the contract parser and the exit codes come
first — every consuming repo's work queue rests on the former, and skills and CI
branch on the latter (mental model, invariant 3).

## Parsing a contract file

Closed 2026-08-27 by `scripts/keel.test.mjs`. RED witnessed by five mutations —
one (widening the marker regex) survived and turned out to be an equivalent
mutant: the regex and the `STATUS[marker]` lookup are redundant defences, and the
test was proven able to fail by breaking both at once.

`parseContract` has no schema behind it: whatever it accepts *is* the contract
format, in every consuming repo at once.

- [x] a `- [x]` line is a held node, `- [ ]` open, `- [~]` deferred, `- [!]` broken — and both `-` and `*` bullets are accepted
- [x] a line whose bracket carries any other character is not a node at all, rather than a node with a guessed status
- [x] a node's group is the nearest preceding `##`-or-deeper heading; a document-title `#` heading is never a group
- [x] two-space indentation nests: a node indented one level reports depth 1, and tabs count as two spaces
- [x] a `(deferred: reason)` or `(defer: reason)` annotation is captured as the node's reason, case-insensitively; `(broken: reason)` and `(regression: reason)` likewise
- [x] a deferred or broken node without such an annotation has a null reason — the fact `contracts --open` exists to catch
- [x] frontmatter between `---` fences yields key/value pairs; a file with no frontmatter yields none and still parses
- [x] node line numbers are 1-based and point at the node's own line, so `file:line` output is clickable

## The contracts command

- [ ] totals count each status across every non-README markdown file under the configured contracts directory
- [ ] the exit code is non-zero exactly when some deferred or broken node lacks a reason — an unexplained deferral is the one thing this command refuses to pass
- [ ] `--open` lists open **and broken** nodes as the work queue; deferred nodes are consciously parked and never appear in it
- [ ] a missing contracts directory fails with advice to run the install skill, not a stack trace
- [ ] `--json` emits the parsed files and totals for machine consumers

## Unknowns

- [ ] a `> UNKNOWN:` blockquote is one question through the end of its blockquote — a multi-line question is never split into several
- [ ] two UNKNOWN blocks in one blockquote are two questions
- [ ] a question is attributed to the nearest preceding heading, so it can be asked when a change touches that domain
- [ ] age comes from `git blame`, and an uncommitted question reports its age as unknown rather than zero — zero would start the staleness clock before the question exists in history
- [ ] the exit code is non-zero exactly when some question has gone unanswered longer than the configured age; fresh questions alone exit zero
- [ ] the scanned paths come from `unknowns.paths` in config, so a repo can exclude documentation that *demonstrates* the marker (this repo must: the doctrine's own example was reported as a real question until the install scoped the paths)

## Mutation scores

Scores are read off Stryker's JSON report on disk, never recalled from console
output — the whole point of the command.

- [ ] the full-suite score counts killed and timeout over killed+timeout+survived+noCoverage; ignored mutants are outside the denominator
- [ ] the covered-only score drops noCoverage from the denominator too
- [ ] a report with no mutants yields a null score rather than a crash or a 100
- [ ] the ceiling is reported — the best score reachable while noCoverage mutants remain
- [ ] the exit code is non-zero exactly when a surface falls below its recorded baseline by more than the tolerance — a ratchet, not a gate: scores below the target but at-or-above baseline pass
- [ ] a configured report file that does not exist is reported as "has Stryker been run?" per surface, and does not fail the ratchet
- [ ] no configured reports at all is a hard failure with advice, not an empty pass

## Mental model checks

- [ ] all seven required sections are matched case-insensitively by heading substring
- [ ] the line count over the soft limit is a FAIL, at it is not
- [ ] an `@MENTAL_MODEL.md` import is detected in CLAUDE.md or AGENTS.md; its absence is a FAIL, because a model nothing pulls into context steers nothing
- [ ] a missing model file exits non-zero with advice to run install
- [ ] the exit code is non-zero exactly when any problem was printed

## Ledger

- [ ] an entry needs a known phase (contract, plan, tdd, verify, review, note) and a non-empty note; anything else fails with the accepted list
- [ ] the ledger file and `.keel/` directory are created on first write, seeded with the append-only header
- [ ] entries append — an existing ledger is never truncated or reordered

## Doctor

- [ ] a missing config, contracts directory, `test`/`lint` command, surface path, or mental model each surface as their own FAIL line
- [ ] stale unknowns fail doctor with a pointer at `keel unknowns`
- [ ] exit code is non-zero exactly when any FAIL was printed — CI's single wire to "is the install intact"

## Not yet contracted

- [ ] `probe` — stack detection, surface discovery, runner detection; report-only today, and its output shapes the install skill's proposals
- [ ] `untested` — the `kindOf` suffix heuristics, the INERT exclusions, the basename matching that links a test to its subject (a known sharp edge: same-named files in different directories collide), and the path-segment exclusions
- [ ] `findRoot` — walks up to the nearest `.keel/config.json` or `.git`, so the engine works from any subdirectory
