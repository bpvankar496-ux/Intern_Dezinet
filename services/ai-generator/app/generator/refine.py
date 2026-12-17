"""Rule-based refine fallback (used when no LLM is configured).
Understands:  add <step> [after|before <step>]  |  remove <step>  |  rename <step> to <new name>"""
import re

from app.models.workflow_models import Edge, Node, Workflow
from app.validators.dag_validator import validate_workflow

HELP = ("Without an LLM key I only understand: 'add <step> [after|before <step>]', 'remove <step>', "
        "'rename <step> to <name>'. Set GEMINI_API_KEY / ANTHROPIC_API_KEY / OPENAI_API_KEY for free-form edits.")


def _find(wf: Workflow, text: str) -> Node:
    t = text.strip().lower()
    hits = [n for n in wf.nodes if t == n.label.lower() or t in n.label.lower()]
    if not hits:
        raise ValueError(f"No step matches '{text.strip()}'")
    return hits[0]


def _uid(wf: Workflow) -> str:
    i = 1
    while any(n.id == f"x{i}" for n in wf.nodes):
        i += 1
    return f"x{i}"


def refine_workflow(wf: Workflow, instruction: str) -> Workflow:
    wf = wf.model_copy(deep=True)
    ins = instruction.strip().rstrip(".")
    if m := re.match(r"^(?:add|insert)\s+(.+?)(?:\s+(after|before)\s+(.+))?$", ins, re.I):
        label = m[1][:1].upper() + m[1][1:]
        new = Node(id=_uid(wf), type="approval" if re.search(r"\bapprov", label, re.I) else "process", label=label)
        mode, anchor = (m[2] or "before").lower(), (_find(wf, m[3]) if m[3] else next(n for n in wf.nodes if n.type == "end"))
        if mode == "before":  # reroute edges that enter the anchor
            for e in wf.edges:
                if e.target == anchor.id:
                    e.target = new.id
            wf.edges.append(Edge(source=new.id, target=anchor.id))
        else:  # reroute edges that leave the anchor
            if anchor.type == "condition":
                raise ValueError("Use 'before <step>' to insert after a decision's branch")
            for e in wf.edges:
                if e.source == anchor.id:
                    e.source = new.id
            wf.edges.append(Edge(source=anchor.id, target=new.id))
        wf.nodes.append(new)
    elif m := re.match(r"^(?:remove|delete)\s+(.+)$", ins, re.I):
        n = _find(wf, m[1])
        if n.type in ("start", "end"):
            raise ValueError("Start/end nodes cannot be removed")
        ins_, outs = [e for e in wf.edges if e.target == n.id], [e for e in wf.edges if e.source == n.id]
        wf.edges = [e for e in wf.edges if n.id not in (e.source, e.target)]
        wf.nodes = [x for x in wf.nodes if x.id != n.id]
        wf.edges += [Edge(source=i.source, target=o.target, condition=i.condition) for i in ins_ for o in outs]
    elif m := re.match(r"^rename\s+(.+?)\s+to\s+(.+)$", ins, re.I):
        _find(wf, m[1]).label = m[2].strip()
    else:
        raise ValueError(HELP)
    errs = validate_workflow(wf)
    if errs:
        raise ValueError("Edit would make the workflow invalid: " + "; ".join(errs))
    return wf
