import json
import os
import sys

import pytest

grpc = pytest.importorskip("grpc")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "app", "generated"))
pb = pytest.importorskip("workflow_pb2", reason="run scripts/gen_proto first")
pbg = pytest.importorskip("workflow_pb2_grpc")

from app.grpc_server import build_server  # noqa: E402


@pytest.fixture(scope="module")
def stub():
    server, port = build_server(0)
    server.start()
    ch = grpc.insecure_channel(f"localhost:{port}")
    yield pbg.WorkflowGeneratorStub(ch)
    server.stop(0)


def test_generate(stub):
    r = stub.GenerateWorkflow(pb.GenerateRequest(prompt="Verify payment. If paid, approve. Otherwise, reject."))
    assert r.success and json.loads(r.workflow_json)["nodes"]


def test_validate_cycle(stub):
    wf = {"workflow_id": "x", "name": "c",
          "nodes": [{"id": "start", "type": "start", "label": "s"}, {"id": "a", "type": "process", "label": "a"},
                    {"id": "end", "type": "end", "label": "e"}],
          "edges": [{"source": "start", "target": "a"}, {"source": "a", "target": "end"},
                    {"source": "a", "target": "start"}]}
    r = stub.ValidateWorkflow(pb.ValidateRequest(workflow_json=json.dumps(wf)))
    assert not r.valid and any("Cycle" in e for e in r.errors)


def test_validate_bad_schema(stub):
    r = stub.ValidateWorkflow(pb.ValidateRequest(workflow_json="{}"))
    assert not r.valid


def test_refine_over_grpc(stub, monkeypatch):
    for k in ("ANTHROPIC_API_KEY", "GEMINI_API_KEY", "OPENAI_API_KEY", "LLM_PROVIDER"):
        monkeypatch.delenv(k, raising=False)
    g = stub.GenerateWorkflow(pb.GenerateRequest(prompt="Verify payment. Approve order."))
    r = stub.RefineWorkflow(pb.RefineRequest(workflow_json=g.workflow_json, instruction="add send email"))
    assert r.success and "Send email" in r.workflow_json


def test_review_over_grpc(stub, monkeypatch):
    for k in ("ANTHROPIC_API_KEY", "GEMINI_API_KEY", "OPENAI_API_KEY", "LLM_PROVIDER"):
        monkeypatch.delenv(k, raising=False)
    g = stub.GenerateWorkflow(pb.GenerateRequest(prompt="Verify payment. If paid, approve. Otherwise, reject."))
    r = stub.ReviewWorkflow(pb.ReviewRequest(workflow_json=g.workflow_json))
    assert r.success and r.source == "rules" and len(r.suggestions) >= 1
