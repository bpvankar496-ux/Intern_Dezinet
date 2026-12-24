"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { clearSession, getUser } from "@/lib/auth";

const FEATURES = [
  { icon: "🧠", tag: "Gemini · Claude · OpenAI", title: "AI Workflow Generator", text: "Describe a process in English, Gujarati or Hindi — type or speak — and get a clean node-and-edge workflow." },
  { icon: "✅", tag: "Pydantic · JSON Schema", title: "DAG Validation", text: "Every workflow is checked: no cycles, every step reachable, labelled decisions, valid fork/join." },
  { icon: "▶️", tag: "Step through", title: "Simulation", text: "Walk through the flow, pick Yes/No at decisions and watch parallel branches meet at joins." },
  { icon: "✨", tag: "Suggestions", title: "AI Review", text: "Find missing failure paths, bottlenecks and approvals that have no owner or time limit." },
  { icon: "📦", tag: "Airflow · BPMN · Mermaid", title: "Export Anywhere", text: "JSON, YAML, Airflow DAG, BPMN 2.0, Mermaid, SVG and PNG — plus import JSON / YAML." },
  { icon: "🕘", tag: "History · Share", title: "Versions & Sharing", text: "Every save is a version with diff and restore. Share a read-only link with your team." },
];
const STEPS = [
  ["1", "Describe", "Type or speak your business process, or start from a template."],
  ["2", "Generate & validate", "AI builds the graph; Python validates it as a proper DAG."],
  ["3", "Edit, simulate, export", "Tweak on the canvas, run a simulation, then export or share."],
];

function MiniFlow() {
  const box = { fill: "#fff", stroke: "#94a3b8" };
  return (
    <svg viewBox="0 0 320 290" className="w-full" role="img" aria-label="Order approval workflow preview">
      <defs>
        <marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#64748b" /></marker>
      </defs>
      <g stroke="#64748b" strokeWidth="1.4" fill="none" markerEnd="url(#ah)">
        <path d="M160 38V62" /><path d="M160 94V112" />
        <path d="M105 146H60V203" /><path d="M215 146H260V203" />
        <path d="M60 234V266H119" /><path d="M260 234V266H201" />
      </g>
      <g fontSize="11" textAnchor="middle" fill="#0f172a">
        <rect x="105" y="10" width="110" height="28" rx="14" fill="#bbf7d0" /><text x="160" y="28">Order placed</text>
        <rect x="100" y="62" width="120" height="32" rx="8" {...box} /><text x="160" y="82">Verify payment</text>
        <polygon points="160,112 215,146 160,180 105,146" fill="#fde68a" /><text x="160" y="150">Paid?</text>
        <text x="84" y="139" fill="#64748b">no</text><text x="236" y="139" fill="#64748b">yes</text>
        <rect x="15" y="204" width="90" height="30" rx="8" {...box} /><text x="60" y="223">Reject</text>
        <rect x="215" y="204" width="90" height="30" rx="8" {...box} /><text x="260" y="223">Approve</text>
        <rect x="120" y="252" width="80" height="28" rx="14" fill="#fecaca" /><text x="160" y="270">Notify</text>
      </g>
    </svg>
  );
}

export default function Landing() {
  const [user, setUser] = useState<string | null>(null);
  useEffect(() => setUser(getUser()), []);
  const start = user ? "/dashboard" : "/login?mode=register";
  const btn = "rounded-xl px-5 py-3 font-semibold transition";

  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="sticky top-0 z-20 border-b bg-[#f5f1e8]/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-3 sm:gap-8 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-green-600 text-sm text-white">⛓</span><span className="hidden sm:inline">AI Workflow Engine</span>
          </Link>
          <nav className="hidden flex-1 justify-center gap-8 text-sm text-stone-600 md:flex">
            <a href="#features" className="hover:text-stone-900">Features</a>
            <a href="#how" className="hover:text-stone-900">How it works</a>
            <Link href="/dashboard" className="hover:text-stone-900">Dashboard</Link>
          </nav>
          <span className="flex-1 md:hidden" />
          {user ? (
            <><Link href="/dashboard" className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700">Open dashboard</Link><button className="rounded-lg border bg-white px-4 py-2 text-sm hover:bg-stone-50" onClick={() => { clearSession(); window.location.href = "/"; }}>Log out</button></>
          ) : (
            <>
              <Link href="/login" className="rounded-lg border bg-white px-4 py-2 text-sm hover:bg-stone-50">Sign in</Link>
              <Link href={start} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700">Get started</Link>
            </>
          )}
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
            <i className="h-1.5 w-1.5 rounded-full bg-green-500" />AI-powered workflow platform
          </span>
          <h1 className="mt-6 text-5xl leading-tight md:text-6xl">
            Describe it.<br /><span className="text-green-600">Watch it become a workflow.</span>
          </h1>
          <p className="mt-6 max-w-md text-stone-500">
            Turn plain-English business processes into validated, editable flowcharts — then simulate, review and export them. In English, ગુજરાતી or हिन्दी.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={start} className={`${btn} bg-green-600 text-white shadow-sm hover:bg-green-700`}>Start building →</Link>
            <a href="#how" className={`${btn} border bg-white/60 hover:bg-white`}>See how it works →</a>
          </div>
          <dl className="mt-12 flex gap-10 border-t pt-6">
            {[["7", "Node types"], ["3", "Languages"], ["7", "Export formats"]].map(([n, l]) => (
              <div key={l}><dt className="text-3xl font-bold text-green-600">{n}</dt><dd className="text-xs uppercase tracking-wider text-stone-500">{l}</dd></div>
            ))}
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <div className="rounded-3xl border bg-white p-6 shadow-xl shadow-stone-300/40"><MiniFlow /></div>
          <span className="absolute -left-4 top-10 rounded-xl border bg-white px-3 py-2 text-xs shadow-lg">🧠 <b className="text-green-600">AI generated</b></span>
          <span className="absolute -right-3 top-32 rounded-xl border bg-white px-3 py-2 text-xs shadow-lg">✓ <b className="text-green-600">Valid DAG</b></span>
          <span className="absolute -bottom-4 left-6 rounded-xl border bg-white px-3 py-2 text-xs shadow-lg">📦 <b className="text-purple-600">Airflow · BPMN</b></span>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-center text-xs font-semibold uppercase tracking-widest text-green-600">What we offer</p>
        <h2 className="mt-2 text-center text-4xl">Everything a process designer needs</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article key={f.title} className="rounded-2xl border bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <div className="text-3xl">{f.icon}</div>
              <span className="mt-4 inline-block rounded-md border border-green-200 bg-green-50 px-2 py-0.5 text-xs text-green-700">{f.tag}</span>
              <h3 className="mt-2 text-lg font-bold">{f.title}</h3>
              <p className="mt-1 text-sm text-stone-500">{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-center text-4xl">How it works</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map(([n, t, d]) => (
            <div key={n} className="rounded-2xl border bg-white p-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-green-600 font-bold text-white">{n}</span>
              <h3 className="mt-4 font-bold">{t}</h3>
              <p className="mt-1 text-sm text-stone-500">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16">
        <div className="rounded-3xl border bg-white p-12 text-center shadow-xl shadow-stone-300/40">
          <h2 className="text-4xl">Ready to map your process?</h2>
          <p className="mt-3 text-stone-500">Create an account to generate, save and share your workflows.</p>
          <Link href={start} className={`${btn} mt-8 inline-block bg-green-600 text-white hover:bg-green-700`}>{user ? "Open dashboard" : "Get started"} →</Link>
        </div>
      </section>

      <footer className="py-8 text-center text-xs text-stone-400">© 2026 AI Workflow Generation Engine · PRJ-013</footer>
    </div>
  );
}
