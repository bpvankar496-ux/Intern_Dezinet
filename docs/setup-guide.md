# Local setup (no Docker) - 3 terminals
1. **AI service**: `cd services/ai-generator`, create venv, `pip install -r requirements.txt`,
   `scripts\gen_proto.bat` (once, and again whenever workflow.proto changes), `python -m app.grpc_server`
2. **Gateway**: `cd services/api-gateway`, `npm install`, `npm run dev`
3. **Web**: `cd apps/web`, `npm install @xyflow/react @dagrejs/dagre yaml` and `npm install -D vitest jsdom @testing-library/react @testing-library/dom`, `npm run dev`
   -> http://localhost:3000/dashboard
4. **Tests**: `cd services/ai-generator && pytest` ; frontend: `cd apps/web && npx vitest run`
5. **Measure AI quality**: `python scripts/eval_corpus.py` (rule-based) or `python scripts/eval_corpus.py --llm` (needs a key)

## Real AI (recommended)
Set a key before starting the AI service, e.g. PowerShell: `$env:GEMINI_API_KEY="..."`
(or `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`). The badge on a workflow shows "AI generated" or "Rule-based".
If the default model name is rejected by the provider, set `LLM_MODEL` to a current one.
