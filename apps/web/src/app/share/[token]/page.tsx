"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import WorkflowCanvas from "@/components/WorkflowCanvas";
import { gql } from "@/lib/graphql-client";
import { SHARED } from "@/graphql/workflow-queries";
import type { Workflow } from "@/types/workflow";

export default function Shared() {
  const { token } = useParams<{ token: string }>();
  const [wf, setWf] = useState<Workflow | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    gql<{ sharedWorkflow: Workflow | null }>(SHARED, { token })
      .then((d) => (d.sharedWorkflow ? setWf(d.sharedWorkflow) : setErr("This link is invalid or sharing was turned off.")))
      .catch((e) => setErr(e.message));
  }, [token]);

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-6 dark:text-slate-100">
      <p className="text-xs uppercase opacity-60">Shared workflow · read only</p>
      {err && <p className="rounded bg-red-100 p-2 text-red-800">{err}</p>}
      {wf && (<><h1 className="text-2xl font-bold">{wf.name}</h1><WorkflowCanvas workflow={wf} readOnly /></>)}
    </main>
  );
}
