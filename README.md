# AI Workflow Generation Engine (PRJ-013)
Describe a business process in plain English (or Gujarati / Hindi, typed or spoken) and get an editable,
validated workflow graph that you can simulate, review with AI, version, share and export.

## Features
- **AI generation** (Gemini / Claude / OpenAI, structured output) with a rule-based fallback; **chat-style refine**
- **Parallel steps** (fork/join), decisions, approvals; roles, SLA and description per node (role colour accents)
- **Validation pipeline**: JSON Schema -> Pydantic -> DAG checks (single start, reachability, no cycles, labelled decisions, fork/join rules)
- **Simulation**: step through the workflow, choose Yes/No at decisions, parallel tokens wait at joins
- **AI review**: concrete suggestions (missing failure paths, bottlenecks, missing owners/SLAs...)
- **Export**: JSON, YAML, Mermaid, Airflow DAG (Python), BPMN 2.0, SVG, PNG. **Import**: JSON / YAML (drag & drop)
- **Templates** gallery, **undo/redo**, live validation badge, MiniMap, dark mode
- **Accounts** (per-user workflows), **version history with diff + restore**, **read-only share links**
- **Voice input** (Chrome/Edge Web Speech API) in English / Gujarati / Hindi

See `docs/` for architecture, API, setup and deployment. Quick start: `docker compose up --build`.

## Quality numbers
`python scripts/eval_corpus.py` (in `services/ai-generator`) runs 20 prompts. Rule-based fallback: simple 12/12,
complex 5/8. Run it with `--llm` and an API key to measure the real AI and put your score here.
