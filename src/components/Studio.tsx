"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import NavBar from "./NavBar";
import NodeEditor from "./NodeEditor";
import WorkflowCanvas from "./WorkflowCanvas";
import CodePreview, { CODE_FORMATS, type CodeFormat } from "./CodePreview";
import ProgressSteps from "./ProgressSteps";
import SimulationPanel from "./SimulationPanel";
import ReviewPanel from "./ReviewPanel";
import HistoryPanel from "./HistoryPanel";
import TemplateGallery from "./TemplateGallery";
import VoiceButton from "./VoiceButton";
import ValidationPanel, { ValidationBadge, type ValidationResult } from "./ValidationPanel";
import { gql } from "@/lib/graphql-client";
import { getToken } from "@/lib/auth";
import { EXPORTS, exportAs, type ExportKind } from "@/lib/export-utils";
import { MAX_IMPORT_BYTES, parseImport } from "@/lib/import-utils";
import { roleColor, rolesOf } from "@/lib/roles";
import { EXAMPLES } from "@/lib/workflow-utils";
import { GENERATE, GET, REFINE, SAVE, SHARE, UNSHARE, VALIDATE } from "@/graphql/workflow-queries";
import type { Workflow } from "@/types/workflow";

type Tab = "canvas" | "edit" | "code" | "history";
const TABS: Tab[] = ["canvas", "edit", "code", "history"];

export default function Studio({ id }: { id?: string }) {
  const [prompt, setPrompt] = useState("");
  const [wf, setWf] = useState<Workflow | null>(null);
  const [saved, setSaved] = useState(true);
  const [persisted, setPersisted] = useState(false); // exists in the database (has a version history)
  const [versionsKey, setVersionsKey] = useState(0);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [tab, setTab] = useState<Tab>("canvas");
  const [codeFmt, setCodeFmt] = useState<CodeFormat>("json");
  const [stage, setStage] = useState(-1); // -1 = idle
  const [instruction, setInstruction] = useState("");
  const [refining, setRefining] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [past, setPast] = useState<Workflow[]>([]);
  const [future, setFuture] = useState<Workflow[]>([]);
  const [showSim, setShowSim] = useState(false);
  const [marks, setMarks] = useState<Record<string, "active" | "visited">>({});
  const [shareUrl, setShareUrl] = useState("");
  const lastPush = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { if (!getToken()) window.location.href = "/login?next=" + encodeURIComponent(window.location.pathname); }, []);

  useEffect(() => {
    if (!id) return;
    gql<{ workflow: Workflow | null }>(GET, { id })
      .then((d) => { if (d.workflow) { setWf(d.workflow); setPersisted(true); resetHistory(); } else setError("Workflow not found"); })
      .catch((e) => setError(e.message));
  }, [id]);

  // live validation (debounced) after every change
  useEffect(() => {
    if (!wf) return;
    setValidation(null);
    const t = setTimeout(() => {
      gql<{ validateWorkflowGraph: ValidationResult }>(VALIDATE, { workflow: wf })
        .then((d) => setValidation(d.validateWorkflowGraph))
        .catch(() => setValidation({ valid: false, errors: ["Validation service unreachable"] }));
    }, 500);
    return () => clearTimeout(t);
  }, [wf]);

  const errorIds = useMemo(() => {
    if (!wf || !validation || validation.valid) return new Set<string>();
    return new Set(wf.nodes.filter((n) => validation.errors.some((e) => e.includes(`'${n.id}'`))).map((n) => n.id));
  }, [wf, validation]);

  // undo/redo: rapid edits (typing) within 800ms collapse into one history step
  const edit = (w: Workflow, force = false) => {
    const now = Date.now();
    if (wf && (force || now - lastPush.current > 800)) {
      setPast((p) => [...p.slice(-49), wf]);
      lastPush.current = now;
    }
    setFuture([]); setWf(w); setSaved(false);
  };
  const undo = () => {
    if (!wf || !past.length) return;
    setFuture((f) => [wf, ...f]); setWf(past[past.length - 1]); setPast((p) => p.slice(0, -1));
    setSaved(false); lastPush.current = 0;
  };
  const redo = () => {
    if (!wf || !future.length) return;
    setPast((p) => [...p, wf]); setWf(future[0]); setFuture((f) => f.slice(1));
    setSaved(false); lastPush.current = 0;
  };
  function resetHistory() { setPast([]); setFuture([]); lastPush.current = 0; }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return; // keep native undo in text fields
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((k === "z" && e.shiftKey) || k === "y") { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // a brand-new, not yet saved workflow (template / import)
  const loadNew = (w: Workflow) => {
    setWf(w); setSaved(false); setPersisted(false); setHistory([]); resetHistory();
    setTab("canvas"); setError(""); setShowSim(false); setShareUrl("");
  };

  const importFile = async (file: File) => {
    try {
      if (file.size > MAX_IMPORT_BYTES) throw new Error("File is too large (max 1 MB)");
      loadNew(parseImport(await file.text(), file.name));
    } catch (e: any) { setError(e.message); }
  };

  const generate = async () => {
    setError(""); setStage(0);
    timer.current = setInterval(() => setStage((s) => Math.min(s + 1, 3)), 900); // visual progress only
    try {
      const d = await gql<{ generateWorkflowFromText: Workflow }>(GENERATE, { prompt });
      setWf(d.generateWorkflowFromText); setSaved(true); setPersisted(true); setHistory([]); resetHistory();
      setTab("canvas"); setShowSim(false); setShareUrl(""); setVersionsKey((k) => k + 1);
    } catch (e: any) { setError(e.message); }
    finally { if (timer.current) clearInterval(timer.current); setStage(-1); }
  };

  const refine = async () => {
    if (!wf || !instruction.trim()) return;
    setError(""); setRefining(true);
    try {
      const d = await gql<{ refineWorkflow: Workflow }>(REFINE, { workflow: wf, instruction });
      edit(d.refineWorkflow, true); setHistory((h) => [...h, instruction]); setInstruction("");
    } catch (e: any) { setError(e.message); }
    finally { setRefining(false); }
  };

  const save = async () => {
    if (!wf) return;
    try { await gql(SAVE, { workflow: wf }); setSaved(true); setPersisted(true); setVersionsKey((k) => k + 1); setError(""); }
    catch (e: any) { setError(e.message); }
  };

  const share = async () => {
    if (!wf) return;
    try {
      const d = await gql<{ shareWorkflow: string }>(SHARE, { id: wf.workflow_id });
      setShareUrl(`${window.location.origin}/share/${d.shareWorkflow}`);
    } catch (e: any) { setError(e.message); }
  };
  const unshare = async () => {
    if (!wf) return;
    try { await gql(UNSHARE, { id: wf.workflow_id }); setShareUrl(""); } catch (e: any) { setError(e.message); }
  };

  const busy = stage >= 0;
  const roles = wf ? rolesOf(wf.nodes) : [];
  const input = "rounded border bg-transparent";
  return (
    <div className="min-h-screen dark:bg-slate-950 dark:text-slate-100">
      <NavBar />
      <main className="mx-auto grid max-w-7xl gap-6 p-6 lg:grid-cols-[360px_1fr]">
        <aside className="space-y-5 rounded-2xl border bg-white p-5 shadow-sm lg:self-start">
          {!id && (
            <section className="space-y-3">
              <h2 className="font-semibold">Describe your process</h2>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((x) => (
                  <button key={x.title} onClick={() => setPrompt(x.text)} className="rounded-full border px-3 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-800">{x.title}</button>
                ))}
              </div>
              <textarea className={`${input} h-36 w-full p-3`} maxLength={2000} value={prompt}
                placeholder="When an employee submits a leave request, the manager approves or rejects it… (English, ગુજરાતી or हिन्दी)" onChange={(e) => setPrompt(e.target.value)} />
              <VoiceButton onText={(t) => setPrompt((p) => (p ? p + " " : "") + t)} />
              <button onClick={generate} disabled={!prompt.trim() || busy} className="w-full rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50">
                {busy ? "Generating…" : "Generate Workflow"}
              </button>
              {busy && <ProgressSteps active={stage} />}
              <label className="block cursor-pointer text-center text-sm underline">
                Import JSON / YAML
                <input type="file" accept=".json,.yaml,.yml" className="hidden" aria-label="Import file"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ""; }} />
              </label>
            </section>
          )}
          {wf && (
            <>
              <section className="space-y-2">
                <h2 className="font-semibold">Refine with AI</h2>
                <p className="text-xs opacity-70">e.g. “add notify manager after verify payment”, “remove reject order”</p>
                <div className="flex gap-2">
                  <input className={`${input} flex-1 px-3 py-2`} value={instruction} maxLength={500} onChange={(e) => setInstruction(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && refine()} placeholder="What should change?" />
                  <button onClick={refine} disabled={refining || !instruction.trim()} className="rounded bg-slate-800 px-3 text-white disabled:opacity-50 dark:bg-slate-600">{refining ? "…" : "Apply"}</button>
                </div>
                {history.length > 0 && <ul className="list-disc pl-5 text-xs opacity-70">{history.map((h, i) => <li key={i}>{h}</li>)}</ul>}
              </section>
              <ReviewPanel wf={wf} />
              <button className="w-full rounded border px-3 py-2" onClick={() => { setShowSim((s) => !s); setTab("canvas"); }}>
                {showSim ? "Stop simulation" : "▶ Simulate"}
              </button>
              {showSim && <SimulationPanel wf={wf} onMarks={setMarks} />}
            </>
          )}
          {error && <p className="rounded bg-red-100 p-2 text-sm text-red-800">{error}</p>}
        </aside>

        <section className="space-y-4">
          {!wf ? (
            <div className="space-y-6">
              <div className="grid h-40 place-items-center rounded-lg border border-dashed text-center opacity-70"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) importFile(f); }}>
                <p>Your workflow will appear here<br /><span className="text-xs">or drop a .json / .yaml file</span></p>
              </div>
              <TemplateGallery onPick={loadNew} />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <input className={`${input} min-w-0 flex-1 px-3 py-1 text-lg font-semibold`} value={wf.name} onChange={(e) => edit({ ...wf, name: e.target.value })} />
                <ValidationBadge result={validation} />
                {wf.source && <span className="rounded-full bg-purple-100 px-3 py-1 text-xs text-purple-800">{wf.source === "llm" ? "AI generated" : wf.source === "template" ? "Template" : "Rule-based"}</span>}
                <button aria-label="Undo" title="Undo (Ctrl+Z)" className="rounded border px-2 py-1 disabled:opacity-40" disabled={!past.length} onClick={undo}>↶</button>
                <button aria-label="Redo" title="Redo (Ctrl+Shift+Z)" className="rounded border px-2 py-1 disabled:opacity-40" disabled={!future.length} onClick={redo}>↷</button>
                <span className="text-xs opacity-70">{saved ? "Saved" : "Unsaved changes"}</span>
                <button className="rounded bg-green-600 px-3 py-1 text-white disabled:opacity-50" disabled={saved} onClick={save}>Save</button>
                <button className="rounded border px-3 py-1 disabled:opacity-40" disabled={!persisted} onClick={share} title="Create a read-only link">Share</button>
                <select aria-label="Export" className={`${input} px-2 py-1`} value="" onChange={(e) => { if (e.target.value) exportAs(e.target.value as ExportKind, wf).catch((x) => setError(x.message)); }}>
                  <option value="">Export…</option>
                  {EXPORTS.map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
              {shareUrl && (
                <div className="flex flex-wrap items-center gap-2 rounded bg-slate-100 p-2 text-sm text-slate-900">
                  <span className="break-all">{shareUrl}</span>
                  <button className="underline" onClick={() => navigator.clipboard?.writeText(shareUrl)}>Copy</button>
                  <button className="underline" onClick={unshare}>Stop sharing</button>
                </div>
              )}
              <ValidationPanel result={validation} />
              <div className="flex gap-1 border-b">
                {TABS.map((t) => (
                  <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm capitalize ${tab === t ? "border-b-2 border-blue-600 font-medium" : "opacity-60"}`}>{t}</button>
                ))}
              </div>
              {tab === "canvas" && (
                <>
                  <WorkflowCanvas workflow={wf} errorIds={errorIds} marks={showSim ? marks : {}} onChange={edit} />
                  {roles.length > 0 && (
                    <div className="flex flex-wrap gap-3 text-xs">
                      {roles.map((r) => <span key={r} className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded" style={{ background: roleColor(r) }} />{r}</span>)}
                    </div>
                  )}
                </>
              )}
              {tab === "edit" && <NodeEditor workflow={wf} onChange={edit} />}
              {tab === "code" && (
                <>
                  <div className="flex gap-1">
                    {CODE_FORMATS.map((f) => (
                      <button key={f} onClick={() => setCodeFmt(f)} className={`rounded border px-3 py-1 text-xs ${codeFmt === f ? "border-blue-600" : "opacity-60"}`}>{f}</button>
                    ))}
                  </div>
                  <CodePreview workflow={wf} format={codeFmt} />
                </>
              )}
              {tab === "history" && (
                <HistoryPanel wf={wf} persisted={persisted} refreshKey={versionsKey} onRestore={(w) => { edit(w, true); setTab("canvas"); }} />
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
