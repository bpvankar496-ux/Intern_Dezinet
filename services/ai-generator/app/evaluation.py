"""Prompt corpus + checker, used by tests and scripts/eval_corpus.py to measure generation quality."""
import json
from pathlib import Path

from app.models.workflow_models import Workflow
from app.validators.dag_validator import validate_workflow

CORPUS = Path(__file__).resolve().parents[1] / "tests" / "corpus" / "prompts.json"


def load_cases() -> list[dict]:
    return json.loads(CORPUS.read_text(encoding="utf-8"))


def check(case: dict, wf: Workflow) -> list[str]:
    problems = [f"invalid graph: {e}" for e in validate_workflow(wf)]
    labels = [n.label.lower() for n in wf.nodes]
    taken, missing = set(), []
    for kw in case.get("keywords", []):  # each keyword must live in its own, different node
        idx = next((i for i, l in enumerate(labels) if kw.lower() in l and i not in taken), None)
        if idx is None:
            missing.append(kw)
        else:
            taken.add(idx)
    if missing:
        problems.append("missing/merged steps: " + ", ".join(missing))
    conds = [n for n in wf.nodes if n.type == "condition"]
    if len(conds) < case.get("min_conditions", 0):
        problems.append(f"expected >= {case['min_conditions']} decision(s), got {len(conds)}")
    if case.get("max_branches") and not any(sum(e.source == c.id for e in wf.edges) >= case["max_branches"] for c in conds):
        problems.append(f"expected a decision with {case['max_branches']}+ branches")
    if sum(n.type == "approval" for n in wf.nodes) < case.get("min_approvals", 0):
        problems.append(f"expected >= {case['min_approvals']} approval node(s)")
    if case.get("fork") and not any(n.type == "fork" for n in wf.nodes):
        problems.append("expected parallel branches (a fork node)")
    return problems
