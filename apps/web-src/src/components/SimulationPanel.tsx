"use client";
import { useEffect, useRef, useState } from "react";
import { choices, initSim, marks, step } from "@/lib/simulate";
import type { Workflow } from "@/types/workflow";

type Marks = Record<string, "active" | "visited">;

export default function SimulationPanel({ wf, onMarks }: { wf: Workflow; onMarks: (m: Marks) => void }) {
  const [s, setS] = useState(() => initSim(wf));
  const cb = useRef(onMarks);
  cb.current = onMarks;
  useEffect(() => setS(initSim(wf)), [wf]);
  useEffect(() => cb.current(marks(s)), [s]);
  useEffect(() => () => cb.current({}), []);
  const label = (id: string) => wf.nodes.find((n) => n.id === id)?.label ?? id;

  return (
    <section className="space-y-2 rounded-lg border p-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Simulation</h2>
        <button className="text-xs underline" onClick={() => setS(initSim(wf))}>Restart</button>
      </div>
      {s.pending ? (
        <div className="space-y-1">
          <p className="text-sm">Decision: <b>{label(s.pending)}</b></p>
          <div className="flex flex-wrap gap-2">
            {choices(wf, s.pending).map((c) => (
              <button key={c} className="rounded bg-amber-500 px-3 py-1 text-white" onClick={() => setS(step(wf, s, c))}>{c}</button>
            ))}
          </div>
        </div>
      ) : s.done ? (
        <p className="text-sm text-green-600">✓ Workflow finished</p>
      ) : (
        <button className="rounded bg-blue-600 px-3 py-1 text-white" onClick={() => setS(step(wf, s))}>Step →</button>
      )}
      <ol className="max-h-40 list-decimal space-y-0.5 overflow-auto pl-5 text-xs opacity-80">
        {s.log.map((l, i) => <li key={i}>{l}</li>)}
      </ol>
    </section>
  );
}
