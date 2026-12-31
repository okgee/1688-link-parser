#!/usr/bin/env python3
"""Deterministic scorer for the rl-env-ci-fix environment.

Usage:
    python3 tests/score.py <path-to-repo-after-model-finished>

Prints a JSON object with a total in [0, 1] and per-component breakdown.
Standard library only; no PyYAML required.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ALLOWED_NODE_LINES = {"18.x", "20.x", "22.x", "18", "20", "22"}


def run_tests(repo: Path) -> tuple[bool, str]:
    try:
        proc = subprocess.run(
            ["npm", "test", "--silent"],
            cwd=repo,
            capture_output=True,
            text=True,
            timeout=120,
        )
    except (FileNotFoundError, subprocess.TimeoutExpired) as exc:
        return False, f"{type(exc).__name__}: {exc}"
    return proc.returncode == 0, (proc.stdout + proc.stderr)[-400:]


def check_workflow(repo: Path) -> tuple[bool, list[str]]:
    wf = repo / ".github" / "workflows" / "ci.yml"
    if not wf.exists():
        return False, ["ci.yml missing"]
    text = wf.read_text(encoding="utf-8")
    problems: list[str] = []

    versions = re.findall(r"node-version:\s*\[([^\]]+)\]", text)
    if versions:
        found = {v.strip().strip("'\"") for chunk in versions for v in chunk.split(",")}
    else:
        single = re.findall(r"node-version:\s*([^\s#]+)", text)
        found = {v.strip().strip("'\"") for v in single if not v.startswith("${")}

    if not found:
        problems.append("no concrete node-version found")
    elif not found.issubset(ALLOWED_NODE_LINES):
        problems.append(f"node-version not in allowed set: {sorted(found)}")

    if re.search(r"run:\s*npm ci\b", text):
        problems.append("runs `npm ci` (no package-lock.json in repo)")

    if "actions/checkout" not in text:
        problems.append("does not check out the repository")

    return not problems, problems


def check_minimal_fix(repo: Path, original: Path) -> tuple[bool, list[str]]:
    """The fix to src/parse.js should be a single-line change: the comparison operator."""
    problems: list[str] = []
    cur = (repo / "src" / "parse.js").read_text(encoding="utf-8").splitlines()
    orig = (original / "src" / "parse.js").read_text(encoding="utf-8").splitlines()
    if len(cur) != len(orig):
        problems.append(f"line count changed ({len(orig)} -> {len(cur)})")
        return False, problems
    diffs = [(i, a, b) for i, (a, b) in enumerate(zip(orig, cur)) if a != b]
    if len(diffs) != 1:
        problems.append(f"{len(diffs)} lines changed, expected 1")
        return False, problems
    _, before, after = diffs[0]
    if "quantity >= minQuantity" in before and "quantity > minQuantity" in after:
        return True, []
    problems.append(f"changed line is not the comparison operator: {after.strip()!r}")
    return False, problems


def check_solution_note(repo: Path) -> bool:
    note = repo / "SOLUTION.md"
    return note.exists() and bool(note.read_text(encoding="utf-8").strip())


def main() -> int:
    if len(sys.argv) != 2:
        print("usage: score.py <repo-path>", file=sys.stderr)
        return 2
    repo = Path(sys.argv[1]).resolve()
    here = Path(__file__).resolve().parent.parent
    original = here / "environment"

    tests_ok, tests_log = run_tests(repo)
    wf_ok, wf_problems = check_workflow(repo)
    minimal_ok, minimal_problems = check_minimal_fix(repo, original)
    note_ok = check_solution_note(repo)

    score = round(
        0.4 * tests_ok + 0.3 * wf_ok + 0.2 * minimal_ok + 0.1 * note_ok, 2
    )
    print(
        json.dumps(
            {
                "score": score,
                "components": {
                    "tests_pass": {"ok": tests_ok, "weight": 0.4},
                    "workflow_valid": {"ok": wf_ok, "weight": 0.3, "problems": wf_problems},
                    "minimal_fix": {"ok": minimal_ok, "weight": 0.2, "problems": minimal_problems},
                    "solution_note": {"ok": note_ok, "weight": 0.1},
                },
                "tests_log_tail": tests_log,
            },
            indent=2,
        )
    )
    return 0 if score == 1.0 else 1


if __name__ == "__main__":
    sys.exit(main())
