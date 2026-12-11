#!/usr/bin/env python3
"""Verify that each TDD slice is genuinely red before it is green.

Creates a detached Git worktree per commit, runs the backend suite, checks the
expected failure/pass counts, then removes the worktree.
"""

from __future__ import annotations

import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]

# name, red commit, expected red failures, expected red passes, green commit, expected green passes
PAIRS = [
    ("Authentication", "99fcac9", 6, 4, "f2c4f6f", 10),
    ("Event management", "710ad07", 8, 10, "8080e24", 18),
    ("Search", "92d358b", 2, 18, "3e777d6", 20),
    ("Booking", "8d87706", 7, 20, "2d1427f", 27),
    ("Cancellation", "4ad1715", 3, 27, "109dc95", 30),
    ("Booking details + UTC", "b0274e3", 2, 30, "6a26597", 32),
]

PASSED = re.compile(r"(\d+) passed")
FAILED = re.compile(r"(\d+) failed")


def run_pytest(worktree: Path) -> tuple[int, int, str]:
    result = subprocess.run(
        [sys.executable, "-m", "pytest", "-q"],
        cwd=worktree / "backend",
        capture_output=True,
        text=True,
    )
    output = (result.stdout or "") + (result.stderr or "")
    passed = int(PASSED.search(output).group(1)) if PASSED.search(output) else 0
    failed = int(FAILED.search(output).group(1)) if FAILED.search(output) else 0
    return failed, passed, output.strip().splitlines()[-1] if output.strip() else "no output"


def check(commit: str, expected_failed: int, expected_passed: int, label: str) -> bool:
    temp_root = Path(tempfile.mkdtemp(prefix="eventflow-tdd-"))
    worktree = temp_root / "repo"
    added = False
    try:
        subprocess.run(
            ["git", "worktree", "add", "--detach", str(worktree), commit],
            cwd=REPO,
            check=True,
            capture_output=True,
            text=True,
        )
        added = True
        failed, passed, summary = run_pytest(worktree)
        ok = failed == expected_failed and passed == expected_passed
        mark = "PASS" if ok else "FAIL"
        print(f"  {mark}  {label:<24} {commit}  expected {expected_failed} failed / {expected_passed} passed  ->  {summary}")
        return ok
    except subprocess.CalledProcessError as exc:
        print(f"  FAIL  {label:<24} {commit}  git worktree error: {exc.stderr.strip()}")
        return False
    finally:
        if added:
            subprocess.run(["git", "worktree", "remove", "--force", str(worktree)], cwd=REPO, capture_output=True)
        shutil.rmtree(temp_root, ignore_errors=True)


def main() -> int:
    print(f"Verifying TDD history in {REPO}\n")
    results = []
    for name, red, red_fail, red_pass, green, green_pass in PAIRS:
        print(f"{name}")
        results.append(check(red, red_fail, red_pass, "red"))
        results.append(check(green, 0, green_pass, "green"))
        print()
    passed = sum(results)
    total = len(results)
    print(f"{passed}/{total} commit states matched the documented history")
    return 0 if passed == total else 1


if __name__ == "__main__":
    raise SystemExit(main())
