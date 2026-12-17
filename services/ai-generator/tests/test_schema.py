from app.validators.schema_validator import validate_schema

OK = {"workflow_id": "w", "name": "n",
      "nodes": [{"id": "start", "type": "start", "label": "s"}, {"id": "end", "type": "end", "label": "e"}],
      "edges": [{"source": "start", "target": "end"}]}


def test_valid():
    assert validate_schema(OK) == []


def test_missing_field():
    assert validate_schema({k: v for k, v in OK.items() if k != "name"})


def test_bad_node_type():
    bad = {**OK, "nodes": [{"id": "a", "type": "wizard", "label": "x"}, OK["nodes"][1]]}
    assert validate_schema(bad)
