export type NodeType = "start" | "process" | "condition" | "approval" | "fork" | "join" | "end";

export interface WfNode { id: string; type: NodeType; label: string; role?: string; description?: string; sla?: string }
export interface WfEdge { source: string; target: string; condition?: string }
export interface Workflow {
  workflow_id: string;
  name: string;
  nodes: WfNode[];
  edges: WfEdge[];
  source?: string;
}
