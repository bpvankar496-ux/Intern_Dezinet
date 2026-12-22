import json

import pytest

from app.generator import llm
from app.generator.workflow_generator import generate_workflow
from app.models.workflow_models import Workflow

GOOD = {"name": "Leave", "nodes": [{"id": "start", "type": "start", "label": "Request"},
                                    {"id": "m", "type": "approval", "label": "Manager approval"},
                                    {"id": "end", "type": "end", "label": "Done"}],
        "edges": [{"source": "start", "target": "m"}, {"source": "m", "target": "end"}]}
BAD = {**GOOD, "edges": [{"source": "start", "target": "m"}]}  # m cannot reach end


@pytest.fixture
def fake_llm(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    def install(*answers):
        it = iter(answers)
        monkeypatch.setattr(llm, "_complete", lambda s, u, kind="workflow": next(it))
    return install


def test_llm_generate_ok(fake_llm):
    fake_llm("```json\n" + json.dumps(GOOD) + "\n```")
    wf = llm.llm_generate("leave request")
    assert wf and wf.source == "llm"


def test_llm_retries_once_after_invalid(fake_llm):
    fake_llm(json.dumps(BAD), json.dumps(GOOD))
    assert llm.llm_generate("x") is not None


def test_llm_failure_returns_none(fake_llm):
    fake_llm(json.dumps(BAD), json.dumps(BAD))
    assert llm.llm_generate("x") is None


def test_refine_keeps_id(fake_llm):
    fake_llm(json.dumps(GOOD))
    old = Workflow(**GOOD, workflow_id="WF-KEEP")
    assert llm.llm_refine(old, "rename").workflow_id == "WF-KEEP"


def test_refine_without_key(monkeypatch):
    for k in ("LLM_PROVIDER", "ANTHROPIC_API_KEY", "GEMINI_API_KEY", "OPENAI_API_KEY"):
        monkeypatch.delenv(k, raising=False)
    with pytest.raises(llm.LLMUnavailable):
        llm.llm_refine(Workflow(**GOOD), "x")


def test_parser_inline_otherwise_and_then():
    w = generate_workflow("Receive order, then verify payment. If paid, approve order, otherwise reject order.")
    labels = [n.label for n in w.nodes]
    assert "Verify payment" in labels and any(n.type == "condition" for n in w.nodes)
    assert any(n.type == "approval" for n in w.nodes)


def test_parser_numbered_list():
    w = generate_workflow("1. Submit form\n2. Review form\n3. Archive form")
    assert len(w.nodes) == 5


def test_rule_refine_add_remove_rename():
    from app.generator.refine import refine_workflow
    w = generate_workflow("Verify payment. Approve order.")
    w2 = refine_workflow(w, "add send email after verify payment")
    assert [n.label for n in w2.nodes if "email" in n.label.lower()]
    w3 = refine_workflow(w2, "rename send email to Notify customer")
    assert any(n.label == "Notify customer" for n in w3.nodes)
    w4 = refine_workflow(w3, "remove notify customer")
    assert len(w4.nodes) == len(w.nodes)
    with pytest.raises(ValueError):
        refine_workflow(w, "make it better")
