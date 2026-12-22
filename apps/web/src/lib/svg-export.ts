import type { Workflow } from "@/types/workflow";
import { roleColor } from "./roles";
import { size, toFlow } from "./workflow-utils";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const FILL: Record<string, string> = { start: "#bbf7d0", end: "#fecaca", condition: "#fde68a", approval: "#bfdbfe", process: "#ffffff", fork: "#0f172a", join: "#0f172a" };

function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let cur = "";
  for (const w of text.split(/\s+/)) {
    if ((cur + " " + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

/** Standalone SVG of the workflow, laid out like the canvas. */
export function toSvg(wf: Workflow): string {
  const { nodes } = toFlow(wf);
  const at = new Map(nodes.map((n) => [n.id, n.position]));
  const M = 40;
  const xs = nodes.flatMap((n) => [n.position.x, n.position.x + size(wf.nodes.find((w) => w.id === n.id)!.type).w]);
  const ys = nodes.flatMap((n) => [n.position.y, n.position.y + size(wf.nodes.find((w) => w.id === n.id)!.type).h]);
  const minX = Math.min(0, ...xs) - M, minY = Math.min(0, ...ys) - M;
  const W = Math.max(200, Math.max(...xs, 0) - minX + M), H = Math.max(120, Math.max(...ys, 0) - minY + M);
  const T = (n: (typeof wf.nodes)[number]) => ({ p: at.get(n.id)!, s: size(n.type) });

  const edges = wf.edges.map((e) => {
    const a = wf.nodes.find((n) => n.id === e.source), b = wf.nodes.find((n) => n.id === e.target);
    if (!a || !b) return "";
    const A = T(a), B = T(b);
    const x1 = A.p.x + A.s.w / 2, y1 = A.p.y + A.s.h, x2 = B.p.x + B.s.w / 2, y2 = B.p.y, my = (y1 + y2) / 2;
    return `<path d="M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}" fill="none" stroke="#64748b" stroke-width="1.5" marker-end="url(#arrow)"/>` +
      (e.condition ? `<text x="${(x1 + x2) / 2 + 6}" y="${my - 4}" font-size="11" fill="#334155">${esc(e.condition)}</text>` : "");
  });
  const shapes = wf.nodes.map((n) => {
    const { p, s } = T(n), cx = p.x + s.w / 2, cy = p.y + s.h / 2;
    const dark = n.type === "fork" || n.type === "join";
    const body = n.type === "condition"
      ? `<polygon points="${cx},${p.y} ${p.x + s.w},${cy} ${cx},${p.y + s.h} ${p.x},${cy}" fill="${FILL.condition}" stroke="#64748b"/>`
      : `<rect x="${p.x}" y="${p.y}" width="${s.w}" height="${s.h}" rx="${n.type === "start" || n.type === "end" ? s.h / 2 : dark ? 6 : 8}" fill="${FILL[n.type]}" stroke="#64748b"/>`;
    const accent = n.role && !dark && n.type !== "condition" ? `<rect x="${p.x}" y="${p.y + 8}" width="4" height="${s.h - 16}" fill="${roleColor(n.role)}"/>` : "";
    const label = dark ? [n.type === "fork" ? "Fork" : "Join"] : wrap(n.label, n.type === "condition" ? 16 : 24);
    const text = label.map((l, i) => `<tspan x="${cx}" dy="${i === 0 ? -(label.length - 1) * 6.5 : 13}">${esc(l)}</tspan>`).join("");
    return `${body}${accent}<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" fill="${dark ? "#ffffff" : "#0f172a"}">${text}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${minX} ${minY} ${W} ${H}" font-family="Arial, Helvetica, sans-serif">
<rect x="${minX}" y="${minY}" width="${W}" height="${H}" fill="#ffffff"/>
<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#64748b"/></marker></defs>
${edges.join("\n")}
${shapes.join("\n")}
</svg>
`;
}

/** Browser only: rasterise the SVG to a PNG blob. */
export function svgToPng(svg: string, scale = 2): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const m = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
    const w = Number(m?.[1] ?? 800), h = Number(m?.[2] ?? 600);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = w * scale; c.height = h * scale;
      const ctx = c.getContext("2d")!;
      ctx.scale(scale, scale); ctx.drawImage(img, 0, 0, w, h);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png");
    };
    img.onerror = () => reject(new Error("PNG export failed"));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}
