import json

import pytest

from app.generator import llm

GOOD = {"name": "Leave", "nodes": [{"id": "start", "type": "start", "label": "Request", "role": None},
                                    {"id": "m", "type": "approval", "label": "Manager approval", "role": "Manager"},
                                    {"id": "end", "type": "end", "label": "Done", "role": None}],
        "edges": [{"source": "start", "target": "m", "condition": None}, {"source": "m", "target": "end", "condition": None}]}


@pytest.fixture
def captured(monkeypatch):
    calls = []

    def install(provider, key, reply):
        monkeypatch.setenv("LLM_PROVIDER", provider)
        monkeypatch.setenv(key, "test-key")
        monkeypatch.setattr(llm, "_post", lambda url, payload, headers: (calls.append((url, payload)) or reply))
        return calls
    return install


def test_anthropic_uses_forced_tool(captured):
    calls = captured("anthropic", "ANTHROPIC_API_KEY", {"content": [{"type": "text", "text": "x"}, {"type": "tool_use", "input": GOOD}]})
    assert llm.llm_generate("leave").source == "llm"
    payload = calls[0][1]
    assert payload["tool_choice"] == {"type": "tool", "name": "emit_workflow"}
    assert payload["tools"][0]["input_schema"]["properties"]["nodes"]


def test_gemini_sends_response_schema(captured):
    calls = captured("gemini", "GEMINI_API_KEY", {"candidates": [{"content": {"parts": [{"text": json.dumps(GOOD)}]}}]})
    assert llm.llm_generate("leave") is not None
    cfg = calls[0][1]["generationConfig"]
    assert cfg["responseSchema"]["type"] == "OBJECT"
    assert "additionalProperties" not in json.dumps(cfg["responseSchema"])


def test_openai_strict_schema_and_nulls(captured):
    calls = captured("openai", "OPENAI_API_KEY", {"choices": [{"message": {"content": json.dumps(GOOD)}}]})
    wf = llm.llm_generate("leave")
    assert wf is not None  # null role/condition are accepted
    rf = calls[0][1]["response_format"]["json_schema"]
    assert rf["strict"] is True
    node = rf["schema"]["properties"]["nodes"]["items"]
    assert set(node["required"]) == set(node["properties"]) and node["additionalProperties"] is False
