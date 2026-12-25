import pytest

from app.evaluation import check, load_cases
from app.generator.workflow_generator import generate_workflow
from app.models.workflow_models import Edge, Node, Workflow
from app.validators.dag_validator import validate_workflow
from app.validators.schema_validator import validate_schema

CASES = load_cases()


def small():
    return Workflow(workflow_id="w", name="t",
                    nodes=[Node(id="start", type="start", label="Start"), Node(id="a", type="process", label="Verify payment"),
                           Node(id="end", type="end", label="End")],
                    edges=[Edge(source="start", target="a"), Edge(source="a", target="end")])


@pytest.mark.parametrize("case", CASES, ids=lambda c: c["prompt"][:40])
def test_every_sample_prompt_gives_a_valid_workflow(case):
    wf = generate_workflow(case["prompt"])
    assert validate_workflow(wf) == []
    assert validate_schema(wf.model_dump(exclude_none=True)) == []


def test_check_accepts_a_matching_workflow():
    assert check({"keywords": ["verify payment"]}, small()) == []


@pytest.mark.parametrize("expectation, message", [
    ({"keywords": ["ship order"]}, "missing/merged steps"),
    ({"min_conditions": 1}, "decision"),
    ({"min_approvals": 1}, "approval"),
    ({"fork": True}, "fork"),
])
def test_check_reports_what_is_missing(expectation, message):
    assert any(message in p for p in check(expectation, small()))
