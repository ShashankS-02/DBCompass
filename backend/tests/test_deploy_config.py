"""Deployment configuration stays consistent with the backend."""

import json
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]


def requirement_lines(path: Path) -> set[str]:
    """Package pins in a requirements file, without comments."""
    lines = set()
    for line in path.read_text(encoding="utf-8").splitlines():
        requirement = line.split("#", 1)[0].strip()
        if requirement:
            lines.add(requirement)
    return lines


def test_vercel_requirements_match_backend() -> None:
    assert requirement_lines(REPO_ROOT / "requirements.txt") == requirement_lines(REPO_ROOT / "backend" / "requirements.txt")


def test_vercel_function_bundles_the_knowledge_base_and_guides() -> None:
    config = json.loads((REPO_ROOT / "vercel.json").read_text(encoding="utf-8"))
    include = config["functions"]["api/index.py"]["includeFiles"]
    assert "knowledge_base/**" in include and "backend/app/**" in include
    for slug_file in ("docs/10_HOW_RECOMMENDATIONS_WORK.md", "docs/11_TECHNICAL_REFERENCE.md"):
        assert slug_file in include
        assert (REPO_ROOT / slug_file).exists()
