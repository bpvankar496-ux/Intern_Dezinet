"use client";
import Link from "next/link";
import GoogleButton from "@/components/GoogleButton";
import { useEffect, useState } from "react";
import { gql } from "@/lib/graphql-client";
import { LOGIN, REGISTER } from "@/graphql/workflow-queries";
import { getToken, setSession } from "@/lib/auth";

const safeNext = () => {
  const n = new URLSearchParams(window.location.search).get("next");
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/";
};

export default function Login() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "register") setMode("register");
    if (getToken()) window.location.href = safeNext(); // already signed in
  }, []);

  const submit = async () => {
    setBusy(true); setErr("");
    try {
      const d = await gql<any>(mode === "login" ? LOGIN : REGISTER, { u, p });
      const r = d.login ?? d.register;
      setSession(r.token, r.username);
      window.location.href = safeNext();
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-sm space-y-5">
        <Link href="/" className="flex items-center justify-center gap-2 font-bold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-green-600 text-white">⛓</span>AI Workflow Engine
        </Link>
        <div className="space-y-4 rounded-3xl border bg-white p-8 shadow-xl shadow-stone-300/40">
          <h1 className="text-3xl">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
          <p className="text-sm text-stone-500">{mode === "login" ? "Log in to open your workflows." : "Save, version and share your workflows."}</p>
          <input className="w-full rounded-xl border p-3" placeholder="Username" value={u} onChange={(e) => setU(e.target.value)} />
          <input className="w-full rounded-xl border p-3" type="password" placeholder="Password (min 8 characters)" value={p}
            onChange={(e) => setP(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
          {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}
          <button className="w-full rounded-xl bg-green-600 py-3 font-semibold text-white hover:bg-green-700 disabled:opacity-50" disabled={busy || !u || !p} onClick={submit}>
            {mode === "login" ? "Log in" : "Register"}
          </button>
          <GoogleButton onError={setErr} onDone={() => { window.location.href = safeNext(); }} />
          <button className="text-sm text-green-700 underline" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "No account? Register" : "Have an account? Log in"}
          </button>
        </div>
        <p className="text-center text-xs text-stone-400"><Link href="/" className="hover:underline">← Back to overview</Link></p>
      </div>
    </main>
  );
}
