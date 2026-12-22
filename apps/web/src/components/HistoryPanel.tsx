"use client";
import { useEffect, useState } from "react";
import { gql } from "@/lib/graphql-client";
import { VERSION, VERSIONS } from "@/graphql/workflow-queries";
import { diffWorkflows, isEmptyDiff } from "@/lib/diff";
import type { Workflow } from "@/types/workflow";

interface Props { wf: Workflow; persisted: boolean; refreshKey: number; onRestore: (w: Workflow) => void }

export default function HistoryPanel({ wf, persisted, refreshKey, onRestore }: Props) {
  const [versions, setVersions] = useState<{ version: number; created_at: string }[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [old, setOld] = useState<Workflow | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!persisted) return;
    gql<{ workflowVersions: { version: number; created_at: string }[] }>(VERSIONS, { id: wf.workflow_id })
      .then((d) => setVersions(d.workflowVersions)).catch((e) => setErr(e.message));
  }, [wf.workflow_id, persisted, refreshKey]);

  const pick = async (v: number) => {
    setSel(v);
    try { setOld((await gql<{ workflowVersion: Workflow }>(VERSION, { id: wf.workflow_id, v })).workflowVersion); }
    catch (e: any) { setErr(e.message); }
  };

  if (!persisted) return <p className="rounded-lg border p-4 text-sm opacity-70">Save the workflow to start its version history.</p>;
  const d = old ? diffWorkflows(old, wf) : null;
  return (
    <div className="grid gap-4 md:grid-cols-[220px_1fr]">
      <ul className="space-y-1">
        {versions.map((v) => (
          <li key={v.version}>
            <button onClick={() => pick(v.version)} className={`w-full rounded border px-3 py-1 text-left text-sm ${sel === v.version ? "border-blue-600" : ""}`}>
              v{v.version} <span className="text-xs opacity-60">{new Date(v.created_at).toLocaleString()}</span>
            </button>
          </li>
        ))}
        {!versions.length && <li className="text-sm opacity-60">No versions yet.</li>}
      </ul>
      <div className="space-y-2 rounded-lg border p-3 text-sm">
        {err && <p className="text-red-600">{err}</p>}
        {!d && <p className="opacity-60">Pick a version to compare it with the current workflow.</p>}
        {d && (
          <>
            <div className="flex items-center justify-between">
              <b>Version v{sel} → current</b>
              <button className="rounded bg-slate-800 px-3 py-1 text-white" onClick={() => old && onRestore(old)}>Restore v{sel}</button>
            </div>
            {isEmptyDiff(d) && <p className="opacity-60">No differences.</p>}
            {d.nameChanged && <p>Name: “{d.nameChanged[0]}” → “{d.nameChanged[1]}”</p>}
            {d.addedNodes.map((n) => <p key={"a" + n.id} className="text-green-600">+ node {n.label}</p>)}
            {d.removedNodes.map((n) => <p key={"r" + n.id} className="text-red-600">− node {n.label}</p>)}
            {d.changedNodes.map((c) => <p key={"c" + c.after.id} className="text-amber-600">~ {c.before.label}: {c.fields.join(", ")} changed</p>)}
            {d.addedEdges.map((e, i) => <p key={"ae" + i} className="text-green-600">+ {e.source} → {e.target}{e.condition ? ` (${e.condition})` : ""}</p>)}
            {d.removedEdges.map((e, i) => <p key={"re" + i} className="text-red-600">− {e.source} → {e.target}{e.condition ? ` (${e.condition})` : ""}</p>)}
          </>
        )}
      </div>
    </div>
  );
}
