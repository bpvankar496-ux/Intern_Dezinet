"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import NavBar from "@/components/NavBar";
import { gql } from "@/lib/graphql-client";
import { DELETE, LIST } from "@/graphql/workflow-queries";
import type { Workflow } from "@/types/workflow";

export default function Workflows() {
  const [items, setItems] = useState<Workflow[] | null>(null);
  const [error, setError] = useState("");
  const load = () => gql<{ listGeneratedWorkflows: Workflow[] }>(LIST).then((d) => setItems(d.listGeneratedWorkflows)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const del = async (id: string) => {
    if (!confirm("Delete this workflow?")) return;
    await gql(DELETE, { id }).catch((e) => setError(e.message));
    load();
  };

  return (
    <div className="min-h-screen dark:bg-slate-950 dark:text-slate-100">
      <NavBar />
      <main className="mx-auto max-w-4xl space-y-4 p-6">
        <h1 className="text-2xl font-bold">My Workflows</h1>
        {error && <p className="rounded bg-red-100 p-2 text-red-800">{error}</p>}
        {items?.length === 0 && <p className="opacity-70">Nothing yet. <Link className="underline" href="/dashboard">Generate your first workflow</Link>.</p>}
        <ul className="divide-y rounded-lg border">
          {items?.map((w) => (
            <li key={w.workflow_id} className="flex items-center justify-between p-3">
              <Link href={`/workflow/${w.workflow_id}`} className="flex-1 hover:underline">
                <span className="font-medium">{w.name}</span>
                <span className="ml-3 text-xs opacity-60">{w.nodes.length} nodes · {w.source === "llm" ? "AI" : "rules"}</span>
              </Link>
              <button className="text-sm text-red-600" onClick={() => del(w.workflow_id)}>Delete</button>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
