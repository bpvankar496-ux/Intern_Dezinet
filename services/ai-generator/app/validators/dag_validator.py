from collections import deque

from app.models.workflow_models import Workflow


def _bfs(starts, adj):
    seen, q = set(starts), deque(starts)
    while q:
        for nxt in adj.get(q.popleft(), []):
            if nxt not in seen:
                seen.add(nxt)
                q.append(nxt)
    return seen


def has_cycle(wf: Workflow) -> bool:
    """Kahn's algorithm: a cycle exists if not every node can be processed."""
    ids = {n.id for n in wf.nodes}
    indeg = {i: 0 for i in ids}
    adj = {i: [] for i in ids}
    for e in wf.edges:
        if e.source in ids and e.target in ids:
            adj[e.source].append(e.target)
            indeg[e.target] += 1
    q = deque(i for i, d in indeg.items() if d == 0)
    seen = 0
    while q:
        cur = q.popleft()
        seen += 1
        for nxt in adj[cur]:
            indeg[nxt] -= 1
            if indeg[nxt] == 0:
                q.append(nxt)
    return seen != len(ids)


MAX_NODES = 100


def validate_workflow(wf: Workflow) -> list[str]:
    """Node/edge ids are always quoted ('id') so the UI can highlight the offending nodes."""
    errors: list[str] = []
    fanout: list[str] = []  # reported alongside graph-wide checks, they must not hide e.g. a cycle
    if len(wf.nodes) > MAX_NODES:
        errors.append(f"Too many nodes (max {MAX_NODES})")
    ids = [n.id for n in wf.nodes]
    dups = sorted({i for i in ids if ids.count(i) > 1})
    if dups:
        errors.append("Duplicate node IDs: " + ", ".join(f"'{d}'" for d in dups))
    idset = set(ids)
    starts = [n.id for n in wf.nodes if n.type == "start"]
    ends = [n.id for n in wf.nodes if n.type == "end"]
    if not starts:
        errors.append("Start node missing")
    elif len(starts) > 1:
        errors.append(f"Only one start node allowed (found {len(starts)})")
    if not ends:
        errors.append("End node missing")

    seen_edges = set()
    for e in wf.edges:
        if e.source not in idset or e.target not in idset:
            errors.append(f"Edge '{e.source}'->'{e.target}' uses unknown node")
        elif e.source == e.target:
            errors.append(f"Self-loop on node '{e.source}'")
        key = (e.source, e.target, e.condition)
        if key in seen_edges:
            errors.append(f"Duplicate edge '{e.source}'->'{e.target}'")
        seen_edges.add(key)

    for n in wf.nodes:
        outs = [e for e in wf.edges if e.source == n.id]
        if n.type == "condition" and (len(outs) < 2 or any(not e.condition for e in outs)):
            errors.append(f"Condition node '{n.id}' needs 2+ outgoing edges, each with a condition label")
        ins = [e for e in wf.edges if e.target == n.id]
        if n.type == "fork" and (len(outs) < 2 or any(e.condition for e in outs)):
            errors.append(f"Fork node '{n.id}' needs 2+ outgoing edges without conditions")
        if n.type == "join" and len(ins) < 2:
            errors.append(f"Join node '{n.id}' needs 2+ incoming edges")
        if n.type not in ("condition", "fork") and len(outs) > 1:
            fanout.append(f"Node '{n.id}' has several outgoing edges; use a fork (parallel) or a condition node")
        if n.type == "end" and outs:
            errors.append(f"End node '{n.id}' must not have outgoing edges")

    if errors:  # graph-wide checks only make sense on a structurally clean graph
        return errors + fanout

    adj, radj = {i: [] for i in idset}, {i: [] for i in idset}
    for e in wf.edges:
        adj[e.source].append(e.target)
        radj[e.target].append(e.source)
    if has_cycle(wf):
        errors.append("Cycle detected: workflow is not a DAG")
    from_start = _bfs(starts, adj)
    to_end = _bfs(ends, radj)
    for n in wf.nodes:
        if n.id not in from_start:
            errors.append(f"Node '{n.id}' is unreachable from start")
        elif n.id not in to_end:
            errors.append(f"Node '{n.id}' cannot reach an end node")
    return errors + fanout
