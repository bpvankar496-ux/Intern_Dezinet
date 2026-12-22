# Architecture
Next.js (React Flow + dagre) -> GraphQL gateway (Node, Apollo, SQLite) -> gRPC -> Python AI service.

- **Frontend** `apps/web`: Studio (prompt, chips, progress, refine chat, validation badge), canvas with
  custom nodes + MiniMap, node editor, JSON/YAML preview/export, history (`/workflows`), `/workflow/[id]`.
- **Gateway** `services/api-gateway`: GraphQL API; workflows stored in SQLite (`data/workflows.db`).
- **AI service** `services/ai-generator`:
  - `llm.py`: Gemini / Claude / OpenAI over plain HTTPS; invalid output is fed back to the model once.
  - `prompt_parser.py` + `workflow_generator.py`: rule-based fallback.
  - `refine.py`: rule-based edits (`add X after Y`, `remove X`, `rename X to Y`) when no LLM is set.
  - Validation pipeline: JSON Schema -> Pydantic -> DAG checks (single start, end exists, no cycles,
    no self-loops/duplicates, every node reachable from start and able to reach an end, labelled conditions).
- **Contract** `contracts/proto/workflow.proto`; **schema** `packages/shared/schemas/workflow.schema.json`.

## Quality measurement
`services/ai-generator/tests/corpus/prompts.json` holds 20 prompts (12 simple, 8 complex: parallel steps,
multi-way decisions, nested conditions). `scripts/eval_corpus.py [--llm]` prints PASS/FAIL per prompt.
The rule-based parser must pass all simple prompts (enforced by pytest); complex ones are meant for the LLM.
LLM calls use provider-native structured output (Claude tool-use, Gemini responseSchema, OpenAI json_schema strict).

## Accounts, limits and sharing
- Gateway: username + password (scrypt hashes), signed bearer tokens; the signing secret is created once in
  `data/.auth_secret`. Every workflow belongs to its owner; other users get "not found".
- AI calls (generate / refine / review) are rate limited per user (`LLM_LIMIT_PER_HOUR`, default 30).
- Share links are random tokens for read-only access; "Stop sharing" revokes them.
- Every save stores a new version (`workflowVersions`, `workflowVersion`); the UI diffs any version with the current one.

## Node types
start, process, approval, condition (2+ labelled outgoing edges), fork (2+ outgoing), join (2+ incoming), end.
Node fields: label, role, sla, description.

## Health check
GraphQL `health` query -> gateway -> gRPC `CheckHealth` -> returns `SERVING`.
