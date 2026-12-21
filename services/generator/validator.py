from schema import Workflow, NodeType


def validate_workflow(wf: Workflow) -> list[str]:
    """Errors ki list return karta hai. Khali list = workflow valid."""
    errors = []
    ids = {n.id for n in wf.nodes}

    for e in wf.edges:
        if e.source not in ids or e.target not in ids:
            errors.append(f"Edge {e.source}->{e.target} unknown node ko point karta hai")

    starts = [n for n in wf.nodes if n.type == NodeType.START]
    if len(starts) != 1:
        errors.append("Exactly ek START node hona chahiye")

    for n in wf.nodes:
        if n.type == NodeType.DECISION:
            out = [e for e in wf.edges if e.source == n.id]
            if len(out) < 2 or any(not e.label for e in out):
                errors.append(f"Decision '{n.label}' ke kam se kam 2 labelled edges chahiye")

    graph = {i: [] for i in ids}
    for e in wf.edges:
        if e.source in ids and e.target in ids:
            graph[e.source].append(e.target)

    state = {}

    def has_cycle(u):
        state[u] = 1
        for v in graph[u]:
            if state.get(v) == 1:
                return True
            if v not in state and has_cycle(v):
                return True
        state[u] = 2
        return False

    if any(i not in state and has_cycle(i) for i in ids):
        errors.append("Workflow me cycle hai")

    if len(starts) == 1:
        seen, stack = set(), [starts[0].id]
        while stack:
            u = stack.pop()
            if u not in seen:
                seen.add(u)
                stack.extend(graph.get(u, []))
        for n in wf.nodes:
            if n.id not in seen:
                errors.append(f"Node '{n.label}' reachable nahi hai")

    return errors