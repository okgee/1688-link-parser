# Solution

**Defect 1 — CI workflow.** `.github/workflows/ci.yml` pinned `node-version: 24.x`, which does not exist (current LTS lines are 20.x and 22.x), and ran `npm ci`, which requires a `package-lock.json` the repository does not have. Changed the matrix to `[20.x, 22.x]` and replaced `npm ci` with `npm install --no-package-lock`.

**Defect 2 — tier selection.** `src/parse.js` used `quantity >= minQuantity`, so a quantity exactly equal to a tier minimum qualified for that tier. The spec and the tests require a strict comparison. Changed one operator to `quantity > minQuantity`.
