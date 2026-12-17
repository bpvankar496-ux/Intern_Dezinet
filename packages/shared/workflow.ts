export type NodeType = "start" | "process" | "condition" | "approval" | "end";

export interface WfNode { id: string; type: NodeType; label: string; role?: string }
export interface WfEdge { source: string; target: string; condition?: string }
export interface Workflow {
  workflow_id: string;
  name: string;
  nodes: WfNode[];
  edges: WfEdge[];
}
