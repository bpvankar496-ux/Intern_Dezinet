import re
from typing import Optional

from app.generator.prompt_parser import parse_prompt
from app.models.workflow_models import Edge, Node, Workflow
from app.validators.dag_validator import validate_workflow


def _label(t: str) -> str:
    return t[:1].upper() + t[1:]


def _mostly_non_latin(text: str) -> bool:
    letters = [c for c in text if c.isalpha()]
    return bool(letters) and sum(ord(c) > 0x024F for c in letters) / len(letters) > 0.3


def generate_workflow(prompt: str, name: Optional[str] = None) -> Workflow:
    if _mostly_non_latin(prompt):
        raise ValueError("Gujarati/Hindi prompts need an AI key (set GEMINI_API_KEY, ANTHROPIC_API_KEY or "
                         "OPENAI_API_KEY). Without a key, write the process in English.")
    letters = [c for c in prompt if c.isalpha()]
    if letters and sum(ord(c) > 0x024F for c in letters) / len(letters) > 0.5:
        raise ValueError("Gujarati/Hindi (non-Latin) prompts need an AI key. Set GEMINI_API_KEY, "
                         "ANTHROPIC_API_KEY or OPENAI_API_KEY, or write the prompt in English.")
    first = re.split(r"[.!?\n]", prompt.strip())[0][:50].strip()
    nodes = [Node(id="start", type="start", label="Start")]
    edges: list[Edge] = []
    tails = [("start", None)]  # (node_id, edge condition)
    n = 0

    def add(type_, label):
        nonlocal n
        n += 1
        if type_ == "process" and re.search(r"\bapprov", label, re.I):
            type_ = "approval"
        nodes.append(Node(id=f"n{n}", type=type_, label=_label(label)))
        return f"n{n}"

    def link(nid):
        for src, cond in tails:
            edges.append(Edge(source=src, target=nid, condition=cond))

    for step in parse_prompt(prompt):
        if step["kind"] == "step":
            nid = add("process", step["text"])
            link(nid)
            tails = [(nid, None)]
        elif step["kind"] == "parallel":
            f = add("fork", "Parallel")
            link(f)
            heads = [add("process", t) for t in step["branches"]]
            j = add("join", "Join")
            edges += [Edge(source=f, target=h) for h in heads] + [Edge(source=h, target=j) for h in heads]
            tails = [(j, None)]
        else:
            c = add("condition", step["cond"].rstrip("?") + "?")
            link(c)
            y, no = add("process", step["yes"]), add("process", step["no"])
            edges += [Edge(source=c, target=y, condition="yes"), Edge(source=c, target=no, condition="no")]
            tails = [(y, None), (no, None)]

    nodes.append(Node(id="end", type="end", label="End"))
    link("end")
    wf = Workflow(name=name or _label(first) or "Generated Workflow", nodes=nodes, edges=edges, source="rules")
    errors = validate_workflow(wf)
    if errors:
        raise ValueError("; ".join(errors))
    return wf
