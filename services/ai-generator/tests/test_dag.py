import pytest
from app.models.workflow_models import Workflow, Node, Edge
from app.validators.dag_validator import validate_workflow
from app.generator.workflow_generator import generate_workflow


def wf(edges):
    nodes = [Node(id="start", type="start", label="S"), Node(id="a", type="process", label="A"),
             Node(id="end", type="end", label="E")]
    return Workflow(name="t", nodes=nodes, edges=[Edge(source=s, target=t) for s, t in edges])


def test_valid_dag():
    assert validate_workflow(wf([("start", "a"), ("a", "end")])) == []


def test_cycle_detected():
    errs = validate_workflow(wf([("start", "a"), ("a", "end"), ("a", "start")]))
    assert any("Cycle" in e for e in errs)


def test_unknown_node():
    assert validate_workflow(wf([("start", "zzz")]))


def test_generate_order_example():
    p = ("Customer places order. Verify payment. If payment is successful, approve order. "
         "Otherwise, reject order.")
    w = generate_workflow(p)
    assert validate_workflow(w) == []
    assert any(n.type == "condition" for n in w.nodes)


def test_empty_prompt_still_valid_or_raises():
    w = generate_workflow("Do something.")
    assert w.nodes[0].type == "start" and w.nodes[-1].type == "end"


def _wf(nodes, edges):
    return Workflow(name="t", nodes=[Node(id=i, type=t, label=i) for i, t in nodes],
                    edges=[Edge(source=s, target=t, condition=c) for s, t, c in edges])


def test_diamond_is_valid():
    w = _wf([("start", "start"), ("c", "condition"), ("a", "process"), ("b", "process"), ("end", "end")],
            [("start", "c", None), ("c", "a", "yes"), ("c", "b", "no"), ("a", "end", None), ("b", "end", None)])
    assert validate_workflow(w) == []


def test_unreachable_node():
    w = _wf([("start", "start"), ("x", "process"), ("end", "end")], [("start", "end", None)])
    assert any("'x' is unreachable" in e for e in validate_workflow(w))


def test_dead_end_node():
    w = _wf([("start", "start"), ("x", "process"), ("end", "end")], [("start", "end", None), ("start", "x", None)])
    assert any("'x' cannot reach" in e for e in validate_workflow(w))


def test_two_starts_and_self_loop():
    w = _wf([("start", "start"), ("s2", "start"), ("a", "process"), ("end", "end")],
            [("start", "a", None), ("s2", "a", None), ("a", "a", None), ("a", "end", None)])
    errs = validate_workflow(w)
    assert any("Only one start" in e for e in errs) and any("Self-loop" in e for e in errs)


def test_condition_needs_labels():
    w = _wf([("start", "start"), ("c", "condition"), ("end", "end")],
            [("start", "c", None), ("c", "end", None)])
    assert any("Condition node 'c'" in e for e in validate_workflow(w))
