import json
from pathlib import Path

import pytest

from app.models.workflow_models import Workflow
from app.validators.dag_validator import validate_workflow
from app.validators.schema_validator import validate_schema

PATH = Path(__file__).resolve().parents[3] / "apps" / "web" / "src" / "lib" / "templates.json"
TEMPLATES = json.loads(PATH.read_text()) if PATH.exists() else []


@pytest.mark.skipif(not TEMPLATES, reason="templates.json not in this checkout")
@pytest.mark.parametrize("t", TEMPLATES, ids=lambda t: t["key"])
def test_template_is_valid(t):
    assert validate_schema(t["workflow"]) == []
    assert validate_workflow(Workflow.model_validate(t["workflow"])) == []
