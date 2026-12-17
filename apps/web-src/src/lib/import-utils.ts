import YAML from "yaml";
import type { NodeType, Workflow } from "@/types/workflow";
import { newId } from "./templates";

const TYPES: NodeType[] = ["start", "process", "condition", "approval", "fork", "join", "end"];
export const MAX_IMPORT_BYTES = 1_000_000;

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);

/** Parse a JSON/YAML export, keep only known fields, and give it a fresh id (never overwrites a saved workflow). */
export function parseImport(text: string, filename = "imported"): Workflow {
  if (text.length > MAX_IMPORT_BYTES) throw new Error("File is too large (max 1 MB)");
  let data: any;
  try {
    data = filename.toLowerCase().match(/\.ya?ml$/) ? YAML.parse(text) : JSON.parse(text);
  } catch (e: any) {
    try { data = YAML.parse(text); } catch { throw new Error(`Could not read file: ${e.message}`); }
  }
  if (!data || typeof data !== "object" || !Array.isArray(data.nodes) || !Array.isArray(data.edges))
    throw new Error("Not a workflow file: it needs 'nodes' and 'edges' lists");
  const nodes = data.nodes.map((n: any, i: number) => {
    if (!str(n?.id) || !str(n?.label)) throw new Error(`Node #${i + 1} needs an id and a label`);
    if (!TYPES.includes(n.type)) throw new Error(`Node '${n.id}' has unknown type '${n.type}'`);
    return { id: String(n.id), type: n.type, label: String(n.label), role: str(n.role), description: str(n.description), sla: str(n.sla) };
  });
  const edges = data.edges.map((e: any, i: number) => {
    if (!str(e?.source) || !str(e?.target)) throw new Error(`Edge #${i + 1} needs a source and a target`);
    return { source: String(e.source), target: String(e.target), condition: str(e.condition) };
  });
  return { workflow_id: newId(), name: str(data.name) ?? filename.replace(/\.\w+$/, ""), nodes, edges, source: "imported" };
}
