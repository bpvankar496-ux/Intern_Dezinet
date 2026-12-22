"use client";
import { useState } from "react";
import { gql } from "@/lib/graphql-client";
import { REVIEW } from "@/graphql/workflow-queries";
import type { Workflow } from "@/types/workflow";

interface Suggestion { severity: string; title: string; detail: string; node_id?: string | null }
const COLOR: Record<string, string> = { info: "bg-blue-100 text-blue-900", warning: "bg-amber-100 text-amber-900", critical: "bg-red-100 text-red-900" };

export default function ReviewPanel({ wf }: { wf: Workflow }) {
  const [items, setItems] = useState<Suggestion[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const run = async () => {
    setBusy(true); setErr("");
    try { setItems((await gql<{ reviewWorkflow: Suggestion[] }>(REVIEW, { workflow: wf })).reviewWorkflow); }
    catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <section className="space-y-2">
      <button className="w-full rounded border px-3 py-2 disabled:opacity-50" disabled={busy} onClick={run}>{busy ? "Reviewing…" : "✨ AI review"}</button>
      {err && <p className="text-xs text-red-600">{err}</p>}
      {items?.length === 0 && <p className="text-sm text-green-600">No issues found.</p>}
      {items?.map((s, i) => (
        <div key={i} className={`rounded p-2 text-sm ${COLOR[s.severity] ?? COLOR.info}`}>
          <b>{s.title}</b>{s.node_id ? <span className="ml-1 text-xs opacity-70">({s.node_id})</span> : null}
          <p className="text-xs">{s.detail}</p>
        </div>
      ))}
    </section>
  );
}
