"""Rule-based workflow review (fallback when no LLM is configured).
Returns a list of {severity: info|warning|critical, title, detail, node_id}."""
import re
from collections import Counter

from app.models.workflow_models import Workflow


def review_workflow(wf: Workflow) -> list[dict]:
    out: list[dict] = []
    add = lambda sev, title, detail, nid="": out.append(  # noqa: E731
        {"severity": sev, "title": title, "detail": detail, "node_id": nid})

    counts = Counter(n.label.strip().lower() for n in wf.nodes)
    for n in wf.nodes:
        if counts[n.label.strip().lower()] > 1 and n.type not in ("start", "end"):
            add("warning", "Duplicate step", f"'{n.label}' appears more than once: merge or rename the repeated steps.", n.id)
        if n.type == "approval" and not n.role:
            add("info", "Approval has no owner", f"Set the role that decides '{n.label}'.", n.id)
        if n.type == "approval" and not n.sla:
            add("info", "Approval has no time limit", f"Add an SLA (e.g. '2 days') to '{n.label}'.", n.id)

    steps = [n for n in wf.nodes if n.type in ("process", "approval")]
    conds = [n for n in wf.nodes if n.type == "condition"]
    if len(steps) >= 5 and not conds:
        add("warning", "No failure paths", "Long linear flow with no decision points: add rejection / error handling.")
    if conds and not any(re.search(r"notif|email|inform|alert|message|remind", n.label, re.I) for n in wf.nodes):
        add("info", "No notification step", "There are decisions but nobody is notified of the outcome.")
    if len(steps) >= 4 and not any(n.type == "fork" for n in wf.nodes):
        add("info", "Possible parallel steps", "Independent steps in a long chain could run in parallel (use a fork/join).")
    return out
