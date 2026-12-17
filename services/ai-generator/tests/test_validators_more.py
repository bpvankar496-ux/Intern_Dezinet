from app.models.workflow_models import Edge, Node, Workflow
from app.validators.dag_validator import validate_workflow


def mk(nodes, edges):
    return Workflow(name="t", nodes=[Node(id=i, type=t, label=i) for i, t in nodes],
                    edges=[Edge(source=e[0], target=e[1], condition=e[2] if len(e) > 2 else None) for e in edges])


BASE = [("start", "start"), ("a", "process"), ("end", "end")]


def has(errs, text):
    return any(text in e for e in errs)


def test_diamond_is_valid():
    w = mk([("start", "start"), ("c", "condition"), ("x", "process"), ("y", "process"), ("end", "end")],
           [("start", "c"), ("c", "x", "yes"), ("c", "y", "no"), ("x", "end"), ("y", "end")])
    assert validate_workflow(w) == []


def test_unreachable_node():
    w = mk(BASE + [("z", "process")], [("start", "a"), ("a", "end"), ("z", "end")])
    assert has(validate_workflow(w), "'z' is unreachable")


def test_dead_end_node_old():
    w = mk(BASE + [("d", "process")], [("start", "a"), ("a", "end"), ("a", "d")])
    assert has(validate_workflow(w), "'d' cannot reach an end")


def test_two_starts():
    w = mk(BASE + [("s2", "start")], [("start", "a"), ("s2", "a"), ("a", "end")])
    assert has(validate_workflow(w), "Only one start")


def test_self_loop():
    assert has(validate_workflow(mk(BASE, [("start", "a"), ("a", "a"), ("a", "end")])), "Self-loop")


def test_duplicate_ids():
    w = mk(BASE + [("a", "process")], [("start", "a"), ("a", "end")])
    assert has(validate_workflow(w), "Duplicate node IDs")


def test_condition_needs_labels():
    w = mk([("start", "start"), ("c", "condition"), ("x", "process"), ("end", "end")],
           [("start", "c"), ("c", "x"), ("c", "end"), ("x", "end")])
    assert has(validate_workflow(w), "Condition node 'c'")


def test_end_with_outgoing():
    w = mk(BASE, [("start", "a"), ("a", "end"), ("end", "a")])
    assert has(validate_workflow(w), "End node 'end'")


def test_longer_cycle():
    w = mk([("start", "start"), ("a", "process"), ("b", "process"), ("c", "process"), ("end", "end")],
           [("start", "a"), ("a", "b"), ("b", "c"), ("c", "a"), ("c", "end")])
    assert has(validate_workflow(w), "Cycle")


def test_dead_end_node():
    w = mk([("start", "start"), ("f", "fork"), ("a", "process"), ("d", "process"), ("end", "end")],
           [("start", "f"), ("f", "a"), ("f", "d"), ("a", "end")])
    assert has(validate_workflow(w), "'d' cannot reach an end")
