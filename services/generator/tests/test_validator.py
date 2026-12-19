import sys, pathlib
sys.path.append(str(pathlib.Path(__file__).resolve().parents[1]))

from schema import Workflow, Node, Edge, NodeType
from validator import validate_workflow


def make(nodes, edges):
    return Workflow(name="t", nodes=nodes, edges=edges)


def test_valid_flow():
    wf = make(
        [Node(id="1", type=NodeType.START, label="Start"),
         Node(id="2", type=NodeType.END, label="End")],
        [Edge(source="1", target="2")],
    )
    assert validate_workflow(wf) == []


def test_cycle_detected():
    wf = make(
        [Node(id="1", type=NodeType.START, label="Start"),
         Node(id="2", type=NodeType.TASK, label="A"),
         Node(id="3", type=NodeType.TASK, label="B")],
        [Edge(source="1", target="2"), Edge(source="2", target="3"), Edge(source="3", target="2")],
    )
    assert "Workflow me cycle hai" in validate_workflow(wf)


def test_orphan_node():
    wf = make(
        [Node(id="1", type=NodeType.START, label="Start"),
         Node(id="2", type=NodeType.END, label="End"),
         Node(id="3", type=NodeType.TASK, label="Orphan")],
        [Edge(source="1", target="2")],
    )
    assert any("reachable nahi" in e for e in validate_workflow(wf))


def test_decision_needs_labels():
    wf = make(
        [Node(id="1", type=NodeType.START, label="Start"),
         Node(id="2", type=NodeType.DECISION, label="Paid?"),
         Node(id="3", type=NodeType.END, label="End")],
        [Edge(source="1", target="2"), Edge(source="2", target="3")],
    )
    assert any("labelled edges" in e for e in validate_workflow(wf))