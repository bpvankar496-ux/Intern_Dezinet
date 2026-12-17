import json
from pathlib import Path

import pytest

from app.generator import llm
from app.generator.review import review_workflow
from app.generator.workflow_generator import generate_workflow
from app.models.workflow_models import Edge, Node, Workflow
from app.validators.dag_validator import validate_workflow
from app.validators.schema_validator import validate_schema

TEMPLATES = Path(__file__).resolve().parents[3] / "apps" / "web" / "src" / "lib" / "templates.json"


def mk(nodes, edges):
    return Workflow(name="t", nodes=[Node(id=i, type=t, label=i) for i, t in nodes], edges=[Edge(source=a, target=b) for a, b in edges])


def test_parallel_sentence_makes_fork_and_join():
    w = generate_workflow("After the order is approved, simultaneously reserve inventory and charge the card. Once both are done, ship the order.")
    types = [n.type for n in w.nodes]
    assert "fork" in types and "join" in types and validate_workflow(w) == []


def test_after_a_and_b_is_parallel():
    w = generate_workflow("Publish an article after the editor approves it and legal has reviewed it.")
    assert any(n.type == "fork" for n in w.nodes) and w.nodes[-2].label.startswith("Publish")


def test_after_with_short_parts_is_not_parallel():
    w = generate_workflow("Send invoice after payment is received and verified.")
    assert not any(n.type == "fork" for n in w.nodes)


def test_fork_needs_two_outputs_and_join_two_inputs():
    bad = mk([("start", "start"), ("f", "fork"), ("a", "process"), ("end", "end")], [("start", "f"), ("f", "a"), ("a", "end")])
    assert any("Fork node 'f'" in e for e in validate_workflow(bad))
    bad2 = mk([("start", "start"), ("a", "process"), ("j", "join"), ("end", "end")], [("start", "a"), ("a", "j"), ("j", "end")])
    assert any("Join node 'j'" in e for e in validate_workflow(bad2))


def test_gujarati_without_key_gives_clear_error():
    with pytest.raises(ValueError, match="AI key"):
        generate_workflow("ગ્રાહક ઓર્ડર આપે ત્યારે ચુકવણી તપાસો")


def test_romanized_gujarati_is_not_blocked_by_script_check():
    assert generate_workflow("Customer order aape. Payment check karo.").nodes


def test_review_rules():
    w = generate_workflow("Collect form. Review form. Review form. Update record. Archive record.")
    titles = " ".join(x["title"] for x in review_workflow(w))
    assert "Duplicate" in titles and "No failure paths" in titles


def test_review_flags_approval_without_role_and_sla():
    w = Workflow(name="x", nodes=[Node(id="start", type="start", label="s"), Node(id="a", type="approval", label="Approve"), Node(id="end", type="end", label="e")],
                 edges=[Edge(source="start", target="a"), Edge(source="a", target="end")])
    assert len(review_workflow(w)) >= 2


def test_llm_review_structured(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "anthropic"); monkeypatch.setenv("ANTHROPIC_API_KEY", "k")
    calls = []
    reply = {"content": [{"type": "tool_use", "input": {"suggestions": [{"severity": "warning", "title": "t", "detail": "d", "node_id": "start"}]}}]}
    monkeypatch.setattr(llm, "_post", lambda u, p, h: (calls.append(p) or reply))
    wf = Workflow(name="x", nodes=[Node(id="start", type="start", label="s"), Node(id="end", type="end", label="e")], edges=[Edge(source="start", target="end")])
    r = llm.llm_review(wf)
    assert r[0]["title"] == "t" and calls[0]["tool_choice"]["name"] == "emit_review"


@pytest.mark.parametrize("t", json.loads(TEMPLATES.read_text()), ids=lambda t: t["key"])
def test_templates_are_valid(t):
    data = {"workflow_id": "WF-T", **t["workflow"]}
    assert validate_schema(data) == []
    assert validate_workflow(Workflow.model_validate(data)) == []
