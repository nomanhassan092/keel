# Keel

A development harness that steers coding agents toward high-quality software.

Behaviour is agreed as a written contract before code exists, built test-first from
the outside in, proven with real command output rather than claims, reconciled
against drift, and adversarially reviewed before it ships.

Keel is a Claude Code plugin. It installs into any project and does not care what
that project is written in.

## Why

An agent is fast, tireless, and eager to report success. Left alone it writes
plausible code, asserts the tests pass, and hands you something that compiles but
does not do what you asked. Prompting it to be careful does not fix this. Changing
what it has to pass through does.

## The arc

| | Skill | Question it answers |
|---|---|---|
| 1 | `/keel:change` | What should be true when this is done? |
| 2 | `/keel:plan` | How, in what order, and what could break? |
| 3 | `/keel:tdd` | Make it true, one node at a time |
| 4 | `/keel:verify` | Is it actually true, and is anything drifting? |
| 5 | `/keel:review` | What did we miss? |

`/keel:ship` runs all five in one pass. `/keel:install` wires Keel into a project,
and `/keel:bootstrap` onboards an existing one — testing strategy, missing test
runners, contracts backfilled from the behaviour already there, and the resulting
test backlog. Pass `--to-contracts` to stop once the behaviour is written
down, leaving a counted queue instead of a shared intention to test more.
`/keel:update` re-vendors a project's engine when the plugin has moved on.

Each skill triggers on natural speech, so the arc usually runs without anyone typing
a slash command: describing a feature enters CONTRACT, asking whether it works
enters VERIFY.

## Install

```
/plugin marketplace add git@github.com:nomanhassan092/keel.git
/plugin install keel@keel-harness
```

Working on Keel itself? Point the marketplace at your clone instead:
`/plugin marketplace add ~/path/to/keel`

Then, in the project you want steered:

```
/keel:install
```

That probes the stack, proposes surfaces and commands, writes `.keel/config.json`
and `contracts/`, and proves every command it configured by running it.

## What lands in a steered project

```
MENTAL_MODEL.md         what the code cannot tell you — imported by CLAUDE.md
contracts/<domain>.md   the behavioural contract — the source of truth for "done"
.keel/config.json       commands and surfaces, every command verified by running it
.keel/ledger.md         append-only record of which gates each change passed
```

`MENTAL_MODEL.md` holds purpose, vocabulary, invariants, the reasons behind
load-bearing decisions, and where the sharp edges are — governed by one rule: it holds
only what you cannot recover by reading the code. `CLAUDE.md` imports it, so it is in
context on every change without anyone remembering it.

Contract nodes use four markers: `[x]` holds and is tested, `[ ]` agreed but not
built, `[~]` deferred with a reason, `[!]` known broken with a reason. Reasons are
mandatory on the last two — silently dropping a requirement is how agent work looks
finished while being partial.

## The engine

`scripts/keel.mjs` — no dependencies, Node 18+. It does only the parts that must not
be misremembered:

```
keel probe                  detect stack, package manager, surfaces, candidate commands
keel contracts [--open]     inventory contract nodes by status
keel untested [--json]      source files with no test file anywhere, by surface
keel model                  check MENTAL_MODEL.md is present, complete, and short
keel unknowns [--json]      every open question, with how long it has gone unanswered
keel mutation [--json]      mutation score per surface, read from Stryker's report
keel ledger <phase> <note>  append a dated entry
keel version [--json]       this engine's version, and how the vendored copy compares
keel doctor                 check the install is intact
```

Judgment stays with the agent. Counting, locating, and recording do not.

## Reading

- [`docs/DOCTRINE.md`](docs/DOCTRINE.md) — the five phases, the nine invariants, the
  five axes of drift. Every skill points here.
- [`docs/MENTAL-MODEL.md`](docs/MENTAL-MODEL.md) — the seven sections, the boundary
  rule that keeps the file from becoming a second README, and why each section earns
  its place.
- [`docs/TESTING-STRATEGY.md`](docs/TESTING-STRATEGY.md) — the four tiers, the rule
  for assigning a test to one, what a good assertion pins, and how the mutation gate is
  split between changed files and a full-suite ratchet. `/keel:bootstrap` writes each
  project its own version of this.
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — why each part is the way it is, including
  the two features that were argued against first and then added, and what is
  deliberately left out.
