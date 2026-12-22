import re

PAR = r"(?:simultaneously|in parallel|at the same time|concurrently)"


def _sentences(prompt: str) -> list[str]:
    out = []
    for line in prompt.split("\n"):
        line = re.sub(r"^\s*(?:\d+[.)]|[-*•])\s*", "", line).strip()
        for s in re.split(r"(?<=[.!?])\s+", line):
            s = s.strip()
            if not s:
                continue
            if re.match(r"^if\b", s, re.I):
                out.append(re.sub(r",?\s+then\s+", ", ", s, count=1, flags=re.I))
            else:
                out += [p for p in re.split(r",?\s+(?:and\s+)?then\s+", s, flags=re.I) if p.strip()]
    return out


def _branches(text: str) -> list[str]:
    return [b.strip() for b in re.split(r",\s*(?:and\s+)?|\s+and\s+", text) if b.strip()]


def parse_prompt(prompt: str) -> list[dict]:
    """Rule-based fallback parser (used when no LLM key is set or the LLM output is invalid).
    Understands steps, if/otherwise decisions and simple parallel phrasing."""
    sents, out, i = _sentences(prompt), [], 0
    step = lambda t: {"kind": "step", "text": t}  # noqa: E731
    while i < len(sents):
        s = sents[i].rstrip(".!?")
        inline = re.match(r"^if\s+(.+?),\s*(.+?),?\s+(?:otherwise|else)[,\s]+(.+)$", s, re.I)
        simple = re.match(r"^if\s+(.+?),\s*(.+)$", s, re.I)
        par = re.match(rf"^(?:(.+?),\s*)?{PAR}[,\s]+(.+)$", s, re.I) or re.match(rf"^()(.+?)\s+{PAR}$", s, re.I)
        after = re.match(r"^(.+?)\s+after\s+(.+?)\s+and\s+(.+)$", s, re.I)
        once = re.match(r"^once\s+(?:both|all)\b[^,]*,\s*(.+)$", s, re.I)
        if inline:
            out.append({"kind": "branch", "cond": inline[1], "yes": inline[2], "no": inline[3]})
        elif simple:
            no = "Stop"
            if i + 1 < len(sents):
                m2 = re.match(r"^(?:otherwise|else)[,\s]*(.+)$", sents[i + 1].rstrip(".!?"), re.I)
                if m2:
                    no, i = m2[1], i + 1
            out.append({"kind": "branch", "cond": simple[1], "yes": simple[2], "no": no})
        elif par and len(_branches(par[2])) >= 2:
            if par[1]:
                out.append(step(par[1]))
            out.append({"kind": "parallel", "branches": _branches(par[2])})
        elif after and len(after[2].split()) >= 3 and len(after[3].split()) >= 3:
            out.append({"kind": "parallel", "branches": [after[2], after[3]]})
            out.append(step(after[1]))
        elif once:
            out.append(step(once[1]))
        else:
            m = re.match(r"^(?:whenever|when)\s+(.+?),\s*(.+)$", s, re.I)
            out += [step(t) for t in ([m[1], m[2]] if m else [s])]
        i += 1
    return out
