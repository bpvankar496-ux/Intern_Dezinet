import pytest

from app.evaluation import check, load_cases
from app.generator.workflow_generator import generate_workflow

CASES = load_cases()


@pytest.mark.parametrize("case", [c for c in CASES if c["tier"] == "simple"], ids=lambda c: c["prompt"][:40])
def test_rule_based_passes_simple_prompts(case):
    assert check(case, generate_workflow(case["prompt"])) == []
