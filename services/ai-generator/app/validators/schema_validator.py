import json
import os
from pathlib import Path

from jsonschema import Draft7Validator

_DEFAULT = Path(__file__).resolve().parents[4] / "packages" / "shared" / "schemas" / "workflow.schema.json"
_SCHEMA = json.loads(Path(os.getenv("SCHEMA_PATH", _DEFAULT)).read_text())
_VALIDATOR = Draft7Validator(_SCHEMA)


def validate_schema(data: dict) -> list[str]:
    return [f"{'/'.join(map(str, e.path)) or 'root'}: {e.message}" for e in _VALIDATOR.iter_errors(data)]
