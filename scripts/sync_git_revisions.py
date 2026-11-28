#!/usr/bin/env python3
"""Sync per-file Git commit history for the Eru Hugo theme.

Supports all Hugo content layouts:
- Flat posts (`content/study/post.md`, `post.en.md`)
- Nested subsections & leaf page bundles (`content/study/mcu/01-foo/index.md`)
- YAML (`---`), TOML (`+++`), and JSON (`{...}`) front matter
- Committed renames (`git log --follow`) and uncommitted working-tree moves
- Automatic filtering of trivial commits (front-matter-only, whitespace,
  newline/blank-line, or line-ending-only edits)

Default mode writes `<site>/data/revisions.json`, which Eru reads automatically
without cluttering Markdown front matter.

Usage (run from your Hugo site root):
  python3 themes/Eru/scripts/sync_git_revisions.py
  python3 themes/Eru/scripts/sync_git_revisions.py --install-hook
  python3 themes/Eru/scripts/sync_git_revisions.py --include-trivial
  python3 themes/Eru/scripts/sync_git_revisions.py --front-matter content/study/post.md
"""

from __future__ import annotations

import argparse
import json
import os
import pathlib
import re
import stat
import subprocess
import sys

SITE_ROOT = pathlib.Path.cwd().resolve()
HUGO_TOML = SITE_ROOT / "hugo.toml"
OUT_FILE = SITE_ROOT / "data" / "revisions.json"

YAML_FM_RE = re.compile(r"^---\r?\n(.*?)\r?\n---(?:\r?\n|$)", re.DOTALL)
TOML_FM_RE = re.compile(r"^\+\+\+\r?\n(.*?)\r?\n\+\+\+(?:\r?\n|$)", re.DOTALL)
CONTENT_DIR_RE = re.compile(r'^contentDir\s*=\s*[\'"]([^\'"]+)[\'"]', re.MULTILINE)
YAML_HISTORY_RE = re.compile(r"(?m)^history:\s*\n(?:[ \t]+.*\n?|\n)*")
TOML_HISTORY_RE = re.compile(r"(?ms)^\[\[history\]\]\r?\n.*?(?=^\[|\Z)")

CV_DATA_STEMS = {"skills", "experience", "education", "certification", "certifications"}


def resolve_content_dir() -> pathlib.Path:
    if HUGO_TOML.exists():
        match = CONTENT_DIR_RE.search(HUGO_TOML.read_text(encoding="utf-8"))
        if match:
            return (SITE_ROOT / match.group(1)).resolve()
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
    for pattern in (YAML_FM_RE, TOML_FM_RE):
        if pattern.match(text):
            return pattern.sub("", text, count=1).strip()
    stripped = text.lstrip()
    if stripped.startswith("{"):
        try:
            _, end = json.JSONDecoder().raw_decode(stripped)
            return stripped[end:].strip()
        except json.JSONDecodeError:
            pass
    return text.strip()


def should_skip_markdown(md_file: pathlib.Path, content_dir: pathlib.Path) -> bool:
    if md_file.name.startswith("_index"):
        return True
    rel_parts = md_file.resolve().relative_to(content_dir.resolve()).parts
    if len(rel_parts) == 2 and rel_parts[0] == "cv":
        base = md_file.name.split(".", 1)[0]
        if base in CV_DATA_STEMS:
            return True
    return False


def build_deleted_head_index(repo_root: pathlib.Path) -> list[str]:
    """Return tracked Markdown paths in HEAD that no longer exist on disk (uncommitted moves)."""
    tracked = run_git(repo_root, "ls-tree", "-r", "--name-only", "HEAD").splitlines()
    return [p for p in tracked if p.endswith(".md") and not (repo_root / p).exists()]


def find_uncommitted_source(rel_to_repo: str, deleted_head_paths: list[str]) -> str | None:
    """Match a moved working-tree Markdown file to its deleted HEAD path by longest trailing suffix."""
    parts = pathlib.PurePosixPath(rel_to_repo).parts
    if not parts:
        return None
    # Leaf bundles (`.../slug/index.md`) require matching at least `slug/index.md`
    min_depth = 2 if parts[-1].startswith("index.") and len(parts) >= 2 else 1
    for depth in range(len(parts), min_depth - 1, -1):
        suffix = "/".join(parts[-depth:])
        matches = [
            p for p in deleted_head_paths if p == suffix or p.endswith("/" + suffix)
        ]
        if len(matches) == 1:
            return matches[0]
    return None


ZERO_WIDTH_RE = re.compile(r"[\ufeff\u200b\u200c\u200d]")
WHITESPACE_RE = re.compile(r"\s+")


def normalize_body_for_compare(body: str) -> str:
    """Normalize body text so newline, blank-line, CRLF, and whitespace-only edits match."""
    cleaned = ZERO_WIDTH_RE.sub("", body)
    return WHITESPACE_RE.sub(" ", cleaned).strip()


def filter_trivial_revisions(revisions: list[dict]) -> list[dict]:
    """Drop newer commits whose substantive body is unchanged from the previous kept commit.

    Input and output are ordered newest-first.
    """
    if len(revisions) <= 1:
        return revisions

    kept_chronological: list[dict] = []
    prev_sig: str | None = None
    for rev in reversed(revisions):
        sig = normalize_body_for_compare(rev.get("body", ""))
        if prev_sig is not None and sig == prev_sig:
            continue
        kept_chronological.append(rev)
        prev_sig = sig

    kept_chronological.reverse()
    return kept_chronological


def extract_file_revisions(
    repo_root: pathlib.Path,
    rel_to_repo: str,
    max_commits: int | None = None,
    include_trivial: bool = False,
) -> list[dict]:
    args = [
        "log",
        "--follow",
        "--name-only",
        "--format=__COMMIT__%x1f%H%x1f%h%x1f%ad%x1f%s",
        "--date=format:%Y.%m.%d",
        "--",
        rel_to_repo,
    ]

    log_out = run_git(repo_root, *args)
    revisions: list[dict] = []
    current_meta: tuple[str, str, str, str] | None = None
    commit_path: str | None = None

    def flush() -> None:
        if current_meta is None:
            return
        full_hash, short_hash, date_str, subject = current_meta
        target_path = commit_path or rel_to_repo
        raw = run_git(repo_root, "show", f"{full_hash}:{target_path}")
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

    for line in log_out.splitlines():
        if line.startswith("__COMMIT__\x1f"):
            flush()
            parts = line.split("\x1f", 4)
            current_meta = (parts[1], parts[2], parts[3], parts[4]) if len(parts) == 5 else None
            commit_path = None
        elif line.strip() and current_meta is not None and commit_path is None:
            commit_path = line.strip()

    flush()
    if not include_trivial:
        revisions = filter_trivial_revisions(revisions)
    if max_commits and max_commits > 0:
        revisions = revisions[:max_commits]
    return revisions


def format_history_yaml(revisions: list[dict]) -> str:
    lines = ["history:"]
    for rev in revisions:
        summary = rev["summary"].replace("\\", "\\\\").replace('"', '\\"')
        lines.append(f'  - version: "{rev["version"]}"')
        lines.append(f'    date: "{rev["date"]}"')
        lines.append(f'    summary: "{summary}"')
        if rev["body"]:
            lines.append("    body: |")
            for body_line in rev["body"].splitlines():
                lines.append(f"      {body_line}" if body_line else "")
    return "\n".join(lines) + "\n"


def format_history_toml(revisions: list[dict]) -> str:
    blocks = []
    for rev in revisions:
        summary = rev["summary"].replace("\\", "\\\\").replace('"', '\\"')
        lines = [
            "[[history]]",
            f'version = "{rev["version"]}"',
            f'date = "{rev["date"]}"',
            f'summary = "{summary}"',
        ]
        if rev["body"]:
            escaped_body = rev["body"].replace('"""', r'\"\"\"')
            lines.append(f'body = """\n{escaped_body}\n"""')
        blocks.append("\n".join(lines))
    return "\n\n".join(blocks) + "\n"


def update_front_matter(md_file: pathlib.Path, revisions: list[dict]) -> bool:
    text = md_file.read_text(encoding="utf-8")
    yaml_match = YAML_FM_RE.match(text)
    if yaml_match:
        fm_body = yaml_match.group(1)
        rest = text[yaml_match.end() :]
        cleaned = YAML_HISTORY_RE.sub("", fm_body).rstrip() + "\n"
        new_fm = cleaned + format_history_yaml(revisions)
        md_file.write_text(f"---\n{new_fm}---\n{rest}", encoding="utf-8")
        return True

    toml_match = TOML_FM_RE.match(text)
    if toml_match:
        fm_body = toml_match.group(1)
        rest = text[toml_match.end() :]
        cleaned = TOML_HISTORY_RE.sub("", fm_body).rstrip() + "\n\n"
        new_fm = cleaned + format_history_toml(revisions)
        md_file.write_text(f"+++\n{new_fm}+++\n{rest}", encoding="utf-8")
        return True

    return False


def install_post_commit_hook(repo_root: pathlib.Path) -> int:
    hook_path = repo_root / ".git" / "hooks" / "post-commit"
    if not hook_path.parent.exists():
        print(f"Git hooks directory not found: {hook_path.parent}", file=sys.stderr)
        return 1

    script_rel = os.path.relpath(os.path.abspath(__file__), SITE_ROOT)
    hook_line = f'python3 "{script_rel}" >/dev/null 2>&1 || true'

    if hook_path.exists():
        existing = hook_path.read_text(encoding="utf-8")
        if "sync_git_revisions.py" in existing:
            print(f"Hook already configured: {hook_path}")
            return 0
        content = existing.rstrip() + "\n" + hook_line + "\n"
    else:
        content = f"#!/usr/bin/env sh\n{hook_line}\n"

    hook_path.write_text(content, encoding="utf-8")
    hook_path.chmod(hook_path.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    print(f"Installed post-commit hook: {hook_path}")
    return 0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Sync Git commit history for Eru Hugo theme.")
    parser.add_argument(
        "--front-matter",
        action="store_true",
        help="Write history directly into Markdown front matter instead of data/revisions.json.",
    )
    parser.add_argument(
        "--install-hook",
        action="store_true",
        help="Install a .git/hooks/post-commit hook to auto-sync data/revisions.json on every commit.",
    )
    parser.add_argument(
        "--max-commits",
        type=int,
        default=None,
        help="Maximum number of commits to keep per file.",
    )
    parser.add_argument(
        "--include-trivial",
        action="store_true",
        help="Keep trivial commits (front-matter-only, whitespace, or newline-only edits).",
    )
    parser.add_argument(
        "paths",
        nargs="*",
        help="Optional Markdown file paths (relative to site root) to sync.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    content_dir = resolve_content_dir()
    if not content_dir.exists():
        print(f"Content directory not found: {content_dir}", file=sys.stderr)
        return 1

    git_root_str = run_git(content_dir, "rev-parse", "--show-toplevel").strip()
    repo_root = pathlib.Path(git_root_str).resolve() if git_root_str else SITE_ROOT

    if args.install_hook:
        return install_post_commit_hook(repo_root)

    if args.paths:
        md_files = [(SITE_ROOT / p).resolve() for p in args.paths if (SITE_ROOT / p).exists()]
    else:
        md_files = sorted(content_dir.rglob("*.md"))

    deleted_head_paths = build_deleted_head_index(repo_root)

    def resolve_revisions(md_file: pathlib.Path) -> list[dict]:
        rel_to_repo = md_file.resolve().relative_to(repo_root).as_posix()
        revs = extract_file_revisions(repo_root, rel_to_repo, args.max_commits, args.include_trivial)
        if not revs and deleted_head_paths:
            prev_path = find_uncommitted_source(rel_to_repo, deleted_head_paths)
            if prev_path:
                revs = extract_file_revisions(repo_root, prev_path, args.max_commits, args.include_trivial)
        return revs

    if args.front_matter:
        updated = 0
        for md_file in md_files:
            if should_skip_markdown(md_file, content_dir):
                continue
            revs = resolve_revisions(md_file)
            if revs and update_front_matter(md_file, revs):
                updated += 1
        print(f"Updated front matter history in {updated} file(s).")
        return 0

    data: dict[str, list[dict]] = {}
    for md_file in md_files:
        if should_skip_markdown(md_file, content_dir):
            continue
        rel_to_content = md_file.resolve().relative_to(content_dir.resolve()).as_posix()
        revs = resolve_revisions(md_file)
        if revs:
            data[rel_to_content] = revs

    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(data)} file histories to {OUT_FILE}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
