"use client";
import type { NodeType, Workflow } from "@/types/workflow";

const TYPES: NodeType[] = ["start", "process", "condition", "approval", "fork", "join", "end"];
const inp = "rounded border bg-transparent px-2 py-1";

export default function NodeEditor({ workflow, onChange }: { workflow: Workflow; onChange: (w: Workflow) => void }) {
  const setNode = (id: string, patch: object) =>
    onChange({ ...workflow, nodes: workflow.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) });
  const removeNode = (id: string) =>
    onChange({ ...workflow, nodes: workflow.nodes.filter((n) => n.id !== id), edges: workflow.edges.filter((e) => e.source !== id && e.target !== id) });
  const addNode = () =>
    onChange({ ...workflow, nodes: [...workflow.nodes, { id: `n${Date.now().toString(36)}`, type: "process", label: "New step" }] });
  const setEdge = (i: number, condition: string) =>
    onChange({ ...workflow, edges: workflow.edges.map((e, j) => (j === i ? { ...e, condition: condition || undefined } : e)) });
  const removeEdge = (i: number) => onChange({ ...workflow, edges: workflow.edges.filter((_, j) => j !== i) });
  const val = (v?: string) => v ?? "";

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Nodes</h2>
        <button className="rounded border px-3 py-1" onClick={addNode}>+ Add node</button>
      </div>
      {workflow.nodes.map((n) => (
        <div key={n.id} className="space-y-1 rounded border p-2">
          <div className="flex gap-2">
            <input className={`${inp} flex-1`} aria-label={`label ${n.id}`} value={n.label} onChange={(e) => setNode(n.id, { label: e.target.value })} />
            <select className={inp} value={n.type} onChange={(e) => setNode(n.id, { type: e.target.value })}>
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
            <button className="text-red-600" aria-label={`delete ${n.id}`} onClick={() => removeNode(n.id)}>✕</button>
          </div>
          {n.type !== "start" && n.type !== "end" && (
            <div className="flex flex-wrap gap-2 text-sm">
              <input className={`${inp} w-36`} placeholder="Role / owner" value={val(n.role)} onChange={(e) => setNode(n.id, { role: e.target.value || undefined })} />
              <input className={`${inp} w-28`} placeholder="SLA (2 days)" value={val(n.sla)} onChange={(e) => setNode(n.id, { sla: e.target.value || undefined })} />
              <input className={`${inp} min-w-40 flex-1`} placeholder="Description" value={val(n.description)} onChange={(e) => setNode(n.id, { description: e.target.value || undefined })} />
            </div>
          )}
        </div>
      ))}
      <h3 className="font-medium">Connections (drag between nodes on the canvas to add)</h3>
      {workflow.edges.map((e, i) => (
        <div key={i} className="flex items-center gap-2 text-sm">
          <span className="flex-1">{e.source} → {e.target}</span>
          <input className={`${inp} w-28`} placeholder="condition" value={val(e.condition)} onChange={(ev) => setEdge(i, ev.target.value)} />
          <button className="text-red-600" onClick={() => removeEdge(i)}>✕</button>
        </div>
      ))}
    </div>
  );
}
