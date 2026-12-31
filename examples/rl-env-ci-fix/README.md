# rl-env-ci-fix — a Harbor-style RL environment

A reproducible reinforcement-learning environment that tests whether a model
can debug a broken CI workflow. The model is dropped into a repository where
`npm test` fails and the GitHub Actions workflow is misconfigured. It must
find the root cause, fix it, and leave the pipeline green.

This is one concrete example of the kind of environment described in the
"Senior Software Engineer" role at micro1: *"create reproducible RL environments
that test a model's ability to solve software-engineering workflows … along
with a golden reference solution."*

## What the model sees

```
repo/
├── .github/workflows/ci.yml     # workflow references a Node version that does not exist
├── package.json
├── src/parse.js                 # has an off-by-one bug in MOQ-tier selection
├── test/parse.test.js           # tests that fail because of the bug
└── README.md                    # task instructions (no hints about the fix)
```

Two independent defects, both of which must be fixed for a full score:

| # | Defect | Where | Symptom |
|---|---|---|---|
| 1 | `node-version: 24.x` (does not exist) and a `run: npm ci` with no `package-lock.json` | `.github/workflows/ci.yml` | Workflow fails at setup |
| 2 | Tier selection uses `>=` where the spec says `>` | `src/parse.js` | 2 of 9 unit tests fail |

## Scoring

`tests/score.py` runs after the model has finished and awards:

- **0.4** — all unit tests pass (`npm test` exit 0)
- **0.3** — workflow YAML parses, uses a Node version in the allowed set, and does not run `npm ci` without a lockfile
- **0.2** — the fix to `src/parse.js` is minimal: exactly one line changed and it is the comparison operator
- **0.1** — the model wrote a short explanation to `SOLUTION.md` (any non-empty content)

The environment is deterministic: same repository, same tests, same scorer.

## Build reproducibility (revised 1 Jan 2027 after review feedback)

The Dockerfile follows three rules so that a cold build in a clean daemon succeeds
and gives the same image every time:

1. **Base image pinned by digest.** `node:22-bookworm-slim@sha256:c88745c2…` is the
   multi-arch index digest (tag pushed 2026-12-19). A tag can be re-pushed; a digest
   cannot. To update, resolve the new index digest and change this one line.
2. **One external package, and it is not optional.** `python3` is installed because
   `tests/score.py` (the verifier) is Python. `git` was removed: with
   `network_mode = "no-network"` the agent cannot clone or fetch anything, so git is
   dead weight and an extra apt dependency. The install is a single layer with
   `--no-install-recommends` and apt lists cleaned in the same `RUN`.
3. **Non-root.** Everything runs as uid 1000 (`agent`), including the verifier. The
   repository and tests are `COPY --chown`ed to that user so the agent can edit
   `src/parse.js` and write `SOLUTION.md` without a permission fix-up layer.

`network_mode` is declared under `[environment]` in `task.toml` (the field the
review harness reads) and duplicated under `[network]` for harnesses that use the
older key.

Verified locally without Docker: `score.py` returns 0.0 on `environment/` and 1.0
after copying `solution/` over it, unchanged by the Dockerfile revision.

## Run it

```bash
# 1. Verify the broken state fails
cd environment && npm test            # expect 2 failing tests

# 2. Apply the golden solution
cp -r solution/* environment/

# 3. Verify the fixed state passes and scores 1.0
cd environment && npm test            # expect 9 passing
python3 ../tests/score.py environment # expect {"score": 1.0, ...}
```

## Layout

```
rl-env-ci-fix/
├── environment/          # the broken repo the model starts from
│   ├── .github/workflows/ci.yml
│   ├── src/parse.js
│   ├── test/parse.test.js
│   ├── package.json
│   └── README.md
├── solution/             # golden reference solution
│   ├── .github/workflows/ci.yml
│   ├── src/parse.js
│   └── SOLUTION.md
├── tests/score.py        # deterministic scorer (0.0 – 1.0)
├── task.toml             # Harbor-style task metadata
└── Dockerfile            # reproducible container for the environment
```

## Why these defects

Both are real failure modes that occur in day-to-day engineering:

- A CI matrix pointing at an unreleased runtime version is usually a typo or
  a copy-paste from a template. The model has to know which Node versions exist.
- An off-by-one in a threshold comparison is the canonical "tests fail but the
  code looks right" bug. The model has to read the spec in the README, read
  the tests, and find the one operator that is wrong.

Neither defect is guessable from the error message alone; both require reading
the surrounding code.

## License

MIT, same as the rest of this repository.
