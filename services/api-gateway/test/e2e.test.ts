// End to end: GraphQL request -> gateway -> gRPC -> Python service and back.
import assert from "node:assert/strict";
import { ChildProcess, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const gateway = path.resolve(__dirname, "..");
const ai = path.resolve(gateway, "../ai-generator");
const venv = path.join(ai, "venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wf-test-"));
const URL_ = "http://localhost:4555/";
// No AI keys, so the results are the same on every run. A temporary database keeps real data safe.
const env = { ...process.env, LLM_PROVIDER: "", GEMINI_API_KEY: "", ANTHROPIC_API_KEY: "", OPENAI_API_KEY: "",
  DB_FILE: path.join(tmp, "test.db"), AI_SERVICE_URL: "localhost:50555" };
const procs: ChildProcess[] = [];
let token = "";

async function gql(query: string, variables: object = {}, auth = token) {
  const res = await fetch(URL_, { method: "POST", body: JSON.stringify({ query, variables }),
    headers: { "content-type": "application/json", ...(auth ? { authorization: `Bearer ${auth}` } : {}) } });
  return (await res.json()) as any;
}

before(async () => {
  const python = fs.existsSync(venv) ? venv : "python";
  procs.push(spawn(python, ["-m", "app.grpc_server"], { cwd: ai, env: { ...env, PORT: "50555" }, stdio: "inherit" }));
  procs.push(spawn(process.execPath, ["--import", "tsx", "src/server.ts"], { cwd: gateway, env: { ...env, PORT: "4555" }, stdio: "inherit" }));
  for (let i = 0; i < 60; i++) {
    if ((await gql("{ health }").catch(() => null))?.data?.health === "SERVING") return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("services did not start");
});

after(() => procs.forEach((p) => p.kill()));

const FIELDS = "workflow_id name nodes { id type label } edges { source target condition }";

test("generating needs a login", async () => {
  const r = await gql(`mutation { generateWorkflowFromText(prompt: "Do something.") { name } }`, {}, "");
  assert.equal(r.errors[0].extensions.code, "UNAUTHENTICATED");
});

test("register, generate, validate and list", async () => {
  const user = await gql(`mutation { register(username: "tester", password: "password123") { token } }`);
  token = user.data.register.token;

  const made = await gql(`mutation($p: String!) { generateWorkflowFromText(prompt: $p) { ${FIELDS} } }`,
    { p: "Employee submits a leave request. Manager reviews the request. If approved, update the leave balance, otherwise notify the employee." });
  const wf = made.data.generateWorkflowFromText;
  assert.ok(wf.nodes.some((n: any) => n.type === "start"));
  assert.ok(wf.nodes.some((n: any) => n.type === "condition"));

  const check = `mutation($w: WorkflowInput!) { validateWorkflowGraph(workflow: $w) { valid errors } }`;
  assert.equal((await gql(check, { w: wf })).data.validateWorkflowGraph.valid, true);
  const broken = { ...wf, edges: [] };
  assert.equal((await gql(check, { w: broken })).data.validateWorkflowGraph.valid, false);

  const list = await gql("{ listGeneratedWorkflows { workflow_id } }");
  assert.equal(list.data.listGeneratedWorkflows[0].workflow_id, wf.workflow_id);
});
