"""Measure generation quality.   python scripts/eval_corpus.py          (rule-based)
                                  python scripts/eval_corpus.py --llm    (needs an API key)"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.evaluation import check, load_cases  # noqa: E402
from app.generator.llm import llm_generate  # noqa: E402
from app.generator.workflow_generator import generate_workflow  # noqa: E402

use_llm = "--llm" in sys.argv
totals = {}
for i, c in enumerate(load_cases(), 1):
    try:
        wf = (llm_generate(c["prompt"]) if use_llm else generate_workflow(c["prompt"]))
        problems = check(c, wf) if wf else ["LLM returned nothing (no key, or output failed validation)"]
    except Exception as e:
        problems = [f"error: {e}"]
    ok, n = totals.get(c["tier"], (0, 0))
    totals[c["tier"]] = (ok + (not problems), n + 1)
    print(f"{i:>2} [{c['tier']:<7}] {'PASS' if not problems else 'FAIL'}  {c['prompt'][:60]!r}")
    for p in problems:
        print("      -", p)
print("\n" + "  ".join(f"{t}: {ok}/{n}" for t, (ok, n) in totals.items()))
