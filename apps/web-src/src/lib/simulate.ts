import type { Workflow } from "@/types/workflow";

export interface SimState {
  active: string[];            // nodes where a token currently sits
  visited: string[];
  arrived: Record<string, number>; // tokens that reached each join so far
  pending: string | null;      // decision node waiting for the user's choice
  log: string[];
  done: boolean;
}

export function initSim(wf: Workflow): SimState {
  const start = wf.nodes.find((n) => n.type === "start");
  return { active: start ? [start.id] : [], visited: start ? [start.id] : [], arrived: {}, pending: null,
    log: start ? [`Started: ${start.label}`] : [], done: !start };
}

export const choices = (wf: Workflow, nodeId: string) =>
  wf.edges.filter((e) => e.source === nodeId && e.condition).map((e) => e.condition as string);

/** Move every token one step. Decisions pause until `choice` is given; joins wait for all incoming tokens. */
export function step(wf: Workflow, s: SimState, choice?: string): SimState {
  if (s.done) return s;
  const byId = (id: string) => wf.nodes.find((n) => n.id === id)!;
  const next = new Set<string>(), visited = new Set(s.visited), arrived = { ...s.arrived }, log = [...s.log];
  const waiting: string[] = [];
  let pending: string | null = null, used = false;

  const arrive = (id: string) => {
    const n = byId(id);
    if (n.type === "join") {
      arrived[id] = (arrived[id] ?? 0) + 1;
      const need = wf.edges.filter((e) => e.target === id).length;
      if (arrived[id] < need) { log.push(`Waiting at "${n.label}" (${arrived[id]}/${need})`); return; }
    }
    next.add(id); visited.add(id); log.push(`→ ${n.label}`);
  };

  for (const id of s.active) {
    const n = byId(id);
    const outs = wf.edges.filter((e) => e.source === id);
    if (n.type === "end") continue; // token finished
    if (n.type === "condition") {
      const e = pending === null && !used && choice !== undefined ? outs.find((o) => o.condition === choice) : undefined;
      if (e) { log.push(`${n.label} → ${choice}`); arrive(e.target); used = true; continue; }
      pending ??= id;
      waiting.push(id);
      continue;
    }
    outs.forEach((e) => arrive(e.target));
  }
  const active = [...waiting, ...next];
  const done = active.length === 0 || active.every((id) => byId(id).type === "end");
  if (done) log.push("Finished");
  return { active, visited: [...visited], arrived, pending, log, done };
}

export const marks = (s: SimState): Record<string, "active" | "visited"> => {
  const m: Record<string, "active" | "visited"> = {};
  s.visited.forEach((id) => (m[id] = "visited"));
  s.active.forEach((id) => (m[id] = "active"));
  return m;
};
