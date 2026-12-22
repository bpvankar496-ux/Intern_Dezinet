import json
import os
import sys
from concurrent import futures

import grpc

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "generated"))
import workflow_pb2 as pb  # noqa: E402
import workflow_pb2_grpc as pbg  # noqa: E402

from app.generator.llm import llm_generate, llm_refine, llm_review  # noqa: E402
from app.generator.refine import refine_workflow  # noqa: E402
from app.generator.review import review_workflow  # noqa: E402
from app.generator.workflow_generator import generate_workflow  # noqa: E402
from app.models.workflow_models import Workflow  # noqa: E402
from app.validators.dag_validator import validate_workflow  # noqa: E402
from app.validators.schema_validator import validate_schema  # noqa: E402


def _ok(wf: Workflow):
    data = wf.model_dump(exclude_none=True)
    errs = validate_schema(data)
    if errs:
        raise ValueError("; ".join(errs))
    return pb.GenerateResponse(workflow_json=json.dumps(data), success=True, message="ok")


def _invalid(msg, errors):
    return pb.ValidateResponse(valid=False, message=msg, errors=errors)


class WorkflowService(pbg.WorkflowGeneratorServicer):
    def CheckHealth(self, request, context):
        return pb.HealthResponse(status="SERVING")

    def GenerateWorkflow(self, request, context):
        try:
            return _ok(llm_generate(request.prompt) or generate_workflow(request.prompt))
        except Exception as e:
            return pb.GenerateResponse(success=False, message=str(e))

    def RefineWorkflow(self, request, context):
        try:
            wf = Workflow.model_validate_json(request.workflow_json)
            try:
                result = llm_refine(wf, request.instruction)
            except Exception:  # no key, or the LLM failed validation -> rule-based edit
                result = refine_workflow(wf, request.instruction)
                result.source = wf.source
            return _ok(result)
        except Exception as e:
            return pb.GenerateResponse(success=False, message=str(e))

    def ReviewWorkflow(self, request, context):
        try:
            wf = Workflow.model_validate_json(request.workflow_json)
            try:
                items, source = llm_review(wf), "llm"
            except Exception:  # no key or LLM failure -> rule-based review
                items, source = review_workflow(wf), "rules"
            return pb.ReviewResponse(success=True, message="ok", source=source,
                                     suggestions=[pb.Suggestion(**i) for i in items])
        except Exception as e:
            return pb.ReviewResponse(success=False, message=str(e))

    def ValidateWorkflow(self, request, context):
        try:
            data = json.loads(request.workflow_json)
        except Exception as e:
            return _invalid("Invalid JSON", [str(e)])
        errs = validate_schema(data)
        if errs:
            return _invalid("Schema error", errs)
        errors = validate_workflow(Workflow.model_validate(data))
        return pb.ValidateResponse(valid=not errors, message="valid" if not errors else "invalid", errors=errors)


def build_server(port: int = 50051):
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=4))
    pbg.add_WorkflowGeneratorServicer_to_server(WorkflowService(), server)
    return server, server.add_insecure_port(f"[::]:{port}")


if __name__ == "__main__":
    server, port = build_server(int(os.getenv("PORT", "50051")))
    server.start()
    print(f"gRPC AI service listening on {port}", flush=True)
    server.wait_for_termination()
