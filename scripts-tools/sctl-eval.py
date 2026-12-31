#!/usr/bin/env python3
"""Evaluate a JavaScript expression in a tab controlled by sctl.

PowerShell 5 mangles quotes in ``sctl page eval "<js>"``: double quotes are
stripped by native argument parsing, so ``querySelector(".x")`` arrives as
``querySelector(.x)``.  This helper reads the expression from a file (or stdin
with ``-``) and passes it to sctl as one argv item.

Usage:
  python scripts-tools/sctl-eval.py <tab-id> <expr-file> [--browser NAME] [--timeout 20s]
  Get-Content -Raw expr.js | python scripts-tools/sctl-eval.py <tab-id> -

Environment:
  SCTL_BIN      path to the sctl executable (default: sctl on PATH, then
                %LOCALAPPDATA%\\sctl\\bin\\sctl.exe)
  SCTL_BROWSER  default browser instance name

The expression runs in the page's main world; a returned Promise is awaited by
sctl.  The result is JSON-serializable output printed by sctl.
"""

import argparse
import os
import shutil
import subprocess
import sys


def find_sctl() -> str:
    env = os.environ.get("SCTL_BIN")
    if env:
        return env
    found = shutil.which("sctl")
    if found:
        return found
    fallback = os.path.join(
        os.environ.get("LOCALAPPDATA", ""), "sctl", "bin", "sctl.exe"
    )
    if os.path.isfile(fallback):
        return fallback
    sys.exit("sctl not found: set SCTL_BIN or put sctl on PATH")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Evaluate a JS expression in a sctl-controlled tab."
    )
    parser.add_argument("tab", help="target tab id")
    parser.add_argument(
        "expr", help="path to a JS expression file, or - to read stdin"
    )
    parser.add_argument(
        "--browser",
        default=os.environ.get("SCTL_BROWSER", ""),
        help="browser instance name or ID prefix (env: SCTL_BROWSER)",
    )
    parser.add_argument(
        "--timeout", default="20s", help="command time limit (default: 20s)"
    )
    args = parser.parse_args()

    if args.expr == "-":
        expression = sys.stdin.read()
    else:
        with open(args.expr, encoding="utf-8") as fh:
            expression = fh.read()

    cmd = [
        find_sctl(),
        "page",
        "eval",
        expression,
        "--tab",
        str(args.tab),
        "--timeout",
        args.timeout,
    ]
    if args.browser:
        cmd += ["--browser", args.browser]

    result = subprocess.run(
        cmd, capture_output=True, text=True, encoding="utf-8", errors="replace"
    )
    sys.stdout.write(result.stdout or "")
    sys.stderr.write(result.stderr or "")
    return result.returncode


if __name__ == "__main__":
    raise SystemExit(main())
