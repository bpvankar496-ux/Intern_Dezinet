import dagre from "@dagrejs/dagre";
import { MarkerType, type Edge, type Node } from "@xyflow/react";
import type { Workflow } from "@/types/workflow";

export const size = (t: string) => (t === "fork" || t === "join" ? { w: 140, h: 28 } : t === "condition" ? { w: 190, h: 100 } : t === "start" || t === "end" ? { w: 170, h: 54 } : { w: 180, h: 60 });

export function toFlow(wf: Workflow, errorIds: Set<string> = new Set()): { nodes: Node[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "TB", nodesep: 50, ranksep: 70 });
  g.setDefaultEdgeLabel(() => ({}));
  wf.nodes.forEach((n) => g.setNode(n.id, { width: size(n.type).w, height: size(n.type).h }));
  wf.edges.forEach((e) => g.hasNode(e.source) && g.hasNode(e.target) && g.setEdge(e.source, e.target));
  dagre.layout(g);

  const nodes: Node[] = wf.nodes.map((n) => {
    const p = g.node(n.id);
    const s = size(n.type);
    return {
      id: n.id,
      type: "wf",
      position: { x: p.x - s.w / 2, y: p.y - s.h / 2 },
      data: { label: n.label, type: n.type, role: n.role, sla: n.sla, error: errorIds.has(n.id) },
    };
  });
  const ids = new Set(wf.nodes.map((n) => n.id));
  const edges: Edge[] = wf.edges
    .map((e, i) => ({
      id: `e${i}`, source: e.source, target: e.target, label: e.condition,
      animated: !!e.condition, markerEnd: { type: MarkerType.ArrowClosed },
    }))
    .filter((e) => ids.has(e.source) && ids.has(e.target));
  return { nodes, edges };
}

export const EXAMPLES = [
  { title: "Order approval", text: "Customer places an order. Verify payment. If payment is successful, approve the order. Otherwise, reject the order. Notify the customer." },
  { title: "Leave request", text: "Employee submits a leave request. Manager reviews the request. If approved, update the leave balance, otherwise notify the employee." },
  { title: "Customer signup", text: "User fills the registration form, then verify the email. If the email is verified, create the account. Otherwise, send a reminder." },
  { title: "Parallel", text: "After the order is approved, simultaneously reserve inventory and charge the card. Once both are done, ship the order." },
  { title: "ગુજરાતી", text: "ગ્રાહક ઓર્ડર આપે છે. પેમેન્ટ ચકાસો. જો પેમેન્ટ સફળ હોય તો ઓર્ડર મંજૂર કરો, નહીં તો રદ કરો. ગ્રાહકને જાણ કરો." },
  { title: "हिन्दी", text: "ग्राहक ऑर्डर देता है। भुगतान जांचें। यदि भुगतान सफल है तो ऑर्डर स्वीकृत करें, अन्यथा अस्वीकार करें। ग्राहक को सूचित करें।" },
];
