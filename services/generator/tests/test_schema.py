import sys, pathlib
sys.path.append(str(pathlib.Path(__file__).resolve().parents[1]))

from schema import Workflow, Node, Edge, NodeType


def test_valid_workflow():
    wf = Workflow(
        name="Order approval",
        nodes=[
            Node(id="1", type=NodeType.START, label="Order placed"),
            Node(id="2", type=NodeType.APPROVAL, label="Manager approves", owner="Manager"),
            Node(id="3", type=NodeType.END, label="Done"),
        ],
        edges=[Edge(source="1", target="2"), Edge(source="2", target="3")],
    )
    assert len(wf.nodes) == 3
    assert wf.edges[0].target == "2"