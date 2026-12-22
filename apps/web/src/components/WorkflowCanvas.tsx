"use client";
import { useEffect, useMemo, useRef } from "react";
import { ReactFlow, Background, Controls, MiniMap, useNodesState, type Connection, type Edge } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Workflow } from "@/types/workflow";
import { toFlow } from "@/lib/workflow-utils";
import WfNode from "./WfNode";

const nodeTypes = { wf: WfNode };
interface Props {
  workflow: Workflow;
  errorIds?: Set<string>;
  marks?: Record<string, "active" | "visited">;
  readOnly?: boolean;
  onChange?: (w: Workflow) => void;
}

export default function WorkflowCanvas({ workflow, errorIds = new Set(), marks = {}, readOnly, onChange }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState<any>([]);
  const edges = useMemo(() => toFlow(workflow).edges, [workflow]);
  const flags = useRef({ errorIds, marks });
  flags.current = { errorIds, marks };

  const decorate = (ns: any[]) =>
    ns.map((n) => ({ ...n, data: { ...n.data, error: flags.current.errorIds.has(n.id), sim: flags.current.marks[n.id] } }));
  // re-layout when the workflow changes; flags are applied separately so dragged nodes stay where they are
  useEffect(() => { setNodes(decorate(toFlow(workflow).nodes)); }, [workflow, setNodes]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setNodes((ns) => decorate(ns)); }, [errorIds, marks, setNodes]); // eslint-disable-line react-hooks/exhaustive-deps

  const onConnect = (c: Connection) => {
    if (!c.source || !c.target || !onChange) return;
    const src = workflow.nodes.find((n) => n.id === c.source);
    const count = workflow.edges.filter((e) => e.source === c.source).length;
    const condition = src?.type === "condition" ? (count === 0 ? "yes" : "no") : undefined;
    onChange({ ...workflow, edges: [...workflow.edges, { source: c.source, target: c.target, condition }] });
  };
  const onEdgesDelete = (del: Edge[]) => {
    const idx = new Set(del.map((e) => Number(e.id.slice(1))));
    onChange?.({ ...workflow, edges: workflow.edges.filter((_, i) => !idx.has(i)) });
  };

  return (
    <div style={{ height: 560 }} className="rounded-lg border bg-white">
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange}
        nodesDraggable={!readOnly} nodesConnectable={!readOnly} elementsSelectable={!readOnly}
        onConnect={onConnect} onEdgesDelete={onEdgesDelete} deleteKeyCode={readOnly ? null : undefined} fitView>
        <Background />
        <Controls showInteractive={false} />
        <MiniMap pannable zoomable />
      </ReactFlow>
    </div>
  );
}
