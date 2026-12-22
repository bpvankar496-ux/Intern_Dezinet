import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { CSSProperties } from "react";
import { roleColor } from "@/lib/roles";

const BG: Record<string, string> = { start: "#bbf7d0", end: "#fecaca", condition: "#fde68a", approval: "#bfdbfe", process: "#ffffff" };
const ICON: Record<string, string> = { start: "▶", end: "■", condition: "?", approval: "✔", process: "⚙" };

export default function WfNode({ data }: NodeProps) {
  const d = data as { label: string; type: string; role?: string; sla?: string; error?: boolean; sim?: "active" | "visited" };
  const isDecision = d.type === "condition";
  const isBar = d.type === "fork" || d.type === "join";
  const base: CSSProperties = {
    background: BG[d.type] ?? "#fff", color: "#0f172a", display: "flex", alignItems: "center",
    justifyContent: "center", textAlign: "center", fontSize: 13, gap: 6,
  };
  const accent = roleColor(d.role);
  const box: CSSProperties = isBar
    ? { width: 140, height: 28, borderRadius: 6, background: "#7c3aed", color: "#fff", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center" }
    : isDecision
    ? { ...base, width: 190, height: 100, padding: "0 40px", clipPath: "polygon(50% 0,100% 50%,50% 100%,0 50%)" }
    : d.type === "start" || d.type === "end"
    ? { ...base, width: 170, height: 54, borderRadius: 999, border: "1px solid #64748b" }
    : { ...base, width: 180, minHeight: 60, padding: 8, borderRadius: 8, border: "1px solid #64748b", borderLeft: `6px solid ${accent ?? "#64748b"}`, flexDirection: "column", gap: 2 };
  const glow = d.sim === "active" ? "drop-shadow(0 0 8px #2563eb)" : d.error ? "drop-shadow(0 0 4px #dc2626)" : undefined;
  return (
    <div style={{ filter: glow, outline: d.sim === "active" ? "3px solid #2563eb" : d.sim === "visited" ? "2px solid #16a34a" : d.error && !isDecision ? "2px solid #dc2626" : undefined, borderRadius: 8 }}>
      <Handle type="target" position={Position.Top} />
      <div style={box}>
        {isBar ? <span>{d.type === "fork" ? "⑂ PARALLEL" : "⋈ JOIN"}</span> : (
          <>
            <span>{ICON[d.type]} {d.label}</span>
            {d.type !== "start" && d.type !== "end" && !isDecision && (d.role || d.sla) && (
              <span style={{ fontSize: 10, color: accent ?? "#475569" }}>{d.role}{d.role && d.sla ? " · " : ""}{d.sla ? `⏱ ${d.sla}` : ""}</span>
            )}
          </>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}
