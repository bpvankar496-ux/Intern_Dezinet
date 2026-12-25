# Testing

## Run the tests
```powershell
cd services/ai-generator
.\venv\Scripts\python -m pytest -q
cd ..\api-gateway
npm test
```

## What is covered
| Area | File |
|---|---|
| DAG rules | services/ai-generator/tests/test_dag.py, test_validators_more.py |
| JSON schema | services/ai-generator/tests/test_schema.py |
| Sample prompts and evaluation | services/ai-generator/tests/test_evaluation.py, test_corpus.py |
| gRPC service | services/ai-generator/tests/test_grpc.py |
| Gateway to gRPC, end to end | services/api-gateway/test/e2e.test.ts |

## Gateway to gRPC contract (contracts/proto/workflow.proto)
| GraphQL | gRPC |
|---|---|
| health | CheckHealth |
| generateWorkflowFromText | GenerateWorkflow |
| refineWorkflow | RefineWorkflow |
| validateWorkflowGraph, saveWorkflow | ValidateWorkflow |
| reviewWorkflow | ReviewWorkflow |

The end-to-end test runs without AI keys, so it checks the rule-based generator.

## UI preview (manual check, not automated)
1. Run `npm run dev` and open http://localhost:3000
2. Register or log in.
3. Enter a process and press Generate. A flowchart appears with a "Valid DAG" badge.
4. Save it and open My Workflows. It is listed there.
