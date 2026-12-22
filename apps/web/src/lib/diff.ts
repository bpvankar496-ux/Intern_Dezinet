import type { WfEdge, WfNode, Workflow } from "@/types/workflow";

export interface Diff {
  nameChanged?: [string, string];
  addedNodes: WfNode[]; removedNodes: WfNode[];
  changedNodes: { before: WfNode; after: WfNode; fields: string[] }[];
  addedEdges: WfEdge[]; removedEdges: WfEdge[];
}
const FIELDS = ["label", "type", "role", "description", "sla"] as const;
const key = (e: WfEdge) => `${e.source}->${e.target}|${e.condition ?? ""}`;

export function diffWorkflows(before: Workflow, after: Workflow): Diff {
  const b = new Map(before.nodes.map((n) => [n.id, n])), a = new Map(after.nodes.map((n) => [n.id, n]));
  const be = new Set(before.edges.map(key)), ae = new Set(after.edges.map(key));
  const changedNodes = after.nodes.filter((n) => b.has(n.id)).flatMap((n) => {
    const o = b.get(n.id)!;
    const fields = FIELDS.filter((f) => (o[f] ?? "") !== (n[f] ?? ""));
    return fields.length ? [{ before: o, after: n, fields: [...fields] }] : [];
  });
  return {
    nameChanged: before.name !== after.name ? [before.name, after.name] : undefined,
    addedNodes: after.nodes.filter((n) => !b.has(n.id)), removedNodes: before.nodes.filter((n) => !a.has(n.id)),
    changedNodes,
    addedEdges: after.edges.filter((e) => !be.has(key(e))), removedEdges: before.edges.filter((e) => !ae.has(key(e))),
  };
}

export const isEmptyDiff = (d: Diff) =>
  !d.nameChanged && !d.addedNodes.length && !d.removedNodes.length && !d.changedNodes.length && !d.addedEdges.length && !d.removedEdges.length;
