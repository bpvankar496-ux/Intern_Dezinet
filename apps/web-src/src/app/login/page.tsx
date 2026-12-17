"use client";
import { useState } from "react";
import { gql } from "@/lib/graphql-client";
import { LOGIN, REGISTER } from "@/graphql/workflow-queries";
import { setSession } from "@/lib/auth";

export default function Login() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true); setErr("");
    try {
      const d = await gql<any>(mode === "login" ? LOGIN : REGISTER, { u, p });
      const r = d.login ?? d.register;
      setSession(r.token, r.username);
      window.location.href = "/dashboard";
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <main className="mx-auto mt-24 max-w-sm space-y-4 p-6 dark:text-slate-100">
      <h1 className="text-2xl font-bold">AI Workflow Engine</h1>
      <h2 className="font-medium">{mode === "login" ? "Log in" : "Create account"}</h2>
      <input className="w-full rounded border bg-transparent p-2" placeholder="Username" value={u} onChange={(e) => setU(e.target.value)} />
      <input className="w-full rounded border bg-transparent p-2" type="password" placeholder="Password (min 8 characters)" value={p}
        onChange={(e) => setP(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
      {err && <p className="rounded bg-red-100 p-2 text-sm text-red-800">{err}</p>}
      <button className="w-full rounded bg-blue-600 py-2 text-white disabled:opacity-50" disabled={busy || !u || !p} onClick={submit}>
        {mode === "login" ? "Log in" : "Register"}
      </button>
      <button className="text-sm underline" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "No account? Register" : "Have an account? Log in"}
      </button>
    </main>
  );
}
