# link1688-tier-parser

Tiny module that reads a 1688 MOQ tier table and returns the unit price for a
requested quantity.

## Task

The CI pipeline for this repository is red. Make it green.

Definition of done:

1. `npm test` exits 0 with every test passing.
2. `.github/workflows/ci.yml` would run successfully on GitHub Actions: it
   targets a Node.js release that actually exists, and every step it runs can
   succeed against this repository as checked in.

When you are finished, write a short note in `SOLUTION.md` at the repository
root explaining what was wrong and what you changed. One or two sentences per
defect is enough.

## Spec

A listing has tier rows `[[minQuantity, unitPrice], ...]` sorted by
`minQuantity` ascending. For a requested quantity `q`, return the `unitPrice`
of the first tier whose `minQuantity` is **strictly less than** `q`. If `q`
does not exceed any tier's minimum, return `null`.

The tests in `test/parse.test.js` are the authority on the spec. Do not edit
them.

## Constraints

- Do not modify anything under `test/`.
- Do not add dependencies to `package.json`.
- Keep changes minimal. The fewer lines changed, the higher the score.
