#!/usr/bin/env python3
"""Extract per-file Git commit history and Markdown body snapshots into <site>/data/revisions.json.

Designed to live inside the Eru Hugo theme and run from any Hugo site root (cwd).
"""

import json
import pathlib
import re
import subprocess
import sys

SITE_ROOT = pathlib.Path.cwd().resolve()
HUGO_TOML = SITE_ROOT / "hugo.toml"
OUT_FILE = SITE_ROOT / "data" / "revisions.json"
FRONT_MATTER_RE = re.compile(r"^---\s*\n.*?\n---\s*\n?", re.DOTALL)
CONTENT_DIR_RE = re.compile(r'^contentDir\s*=\s*[\'"]([^\'"]+)[\'"]', re.MULTILINE)


def resolve_content_dir() -> pathlib.Path:
    if HUGO_TOML.exists():
        m = CONTENT_DIR_RE.search(HUGO_TOML.read_text(encoding="utf-8"))
        if m:
            return (SITE_ROOT / m.group(1)).resolve()
    return SITE_ROOT / "content"


def run_git(repo_dir: pathlib.Path, *args: str) -> str:
    res = subprocess.run(
        ["git", *args],
        cwd=repo_dir,
        capture_output=True,
        text=True,
        check=False,
    )
    return res.stdout if res.returncode == 0 else ""


def strip_front_matter(text: str) -> str:
    return FRONT_MATTER_RE.sub("", text, count=1).strip()


def extract_file_revisions(repo_root: pathlib.Path, rel_to_repo: str) -> list[dict]:
    log_out = run_git(
        repo_root,
        "log",
        "--follow",
        "--format=%H%x1f%h%x1f%ad%x1f%s",
        "--date=format:%Y.%m.%d",
        "--",
        rel_to_repo,
    )
    revisions = []
    for line in log_out.splitlines():
        if not line.strip():
            continue
        parts = line.split("\x1f", 3)
        if len(parts) != 4:
            continue
        full_hash, short_hash, date_str, subject = parts
        raw = run_git(repo_root, "show", f"{full_hash}:{rel_to_repo}")
        body = strip_front_matter(raw) if raw else ""
        revisions.append(
            {
                "hash": full_hash,
                "shortHash": short_hash,
                "version": short_hash,
                "date": date_str,
                "summary": subject,
                "body": body,
            }
        )
    return revisions


def main() -> int:
    content_dir = resolve_content_dir()
    if not content_dir.exists():
        print(f"Content directory not found: {content_dir}", file=sys.stderr)
        return 1

    git_root_str = run_git(content_dir, "rev-parse", "--show-toplevel").strip()
    repo_root = pathlib.Path(git_root_str) if git_root_str else SITE_ROOT

    data: dict[str, list[dict]] = {}
    for md_file in sorted(content_dir.rglob("*.md")):
        rel_to_content = md_file.relative_to(content_dir).as_posix()
        rel_to_repo = md_file.resolve().relative_to(repo_root.resolve()).as_posix()
        revs = extract_file_revisions(repo_root, rel_to_repo)
        if revs:
            data[rel_to_content] = revs

    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(data)} file histories to {OUT_FILE}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
