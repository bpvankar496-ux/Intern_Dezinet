import { describe, expect, it } from "vitest";
import { toAirflow, toBPMN, toMermaid } from "./code-export";
import { diffWorkflows, isEmptyDiff } from "./diff";
import { parseImport } from "./import-utils";
import { choices, initSim, step } from "./simulate";
import { toSvg } from "./svg-export";
import { TEMPLATES } from "./templates";
import type { Workflow } from "@/types/workflow";

const T = (key: string) => TEMPLATES.find((t) => t.key === key)!.workflow;
const parseXml = (s: string) => new DOMParser().parseFromString(s, "application/xml");

describe("simulation", () => {
  const wf = T("leave");
  it("pauses at a decision and follows the chosen branch", () => {
    let s = initSim(wf);
    s = step(wf, s); s = step(wf, s);              // start -> review -> dec
    expect(s.active).toEqual(["dec"]);
    s = step(wf, s);                                // no choice: stays and asks
    expect(s.pending).toBe("dec");
    expect(choices(wf, "dec").sort()).toEqual(["no", "yes"]);
    s = step(wf, s, "no");
    expect(s.visited).toContain("rej");
    expect(s.visited).not.toContain("update");
  });
  it("runs to the end", () => {
    const w = T("leave");
    let s = initSim(w);
    for (let i = 0; i < 8 && !s.done; i++) s = step(w, s, "yes");
    expect(s.done).toBe(true);
    expect(s.visited).toContain("end");
  });
  it("forks into parallel tokens and waits at the join", () => {
    const w = T("onboarding");
    let s = initSim(w);
    s = step(w, s); s = step(w, s); s = step(w, s);    // start -> docs -> fork -> 3 branches
    expect(s.active.sort()).toEqual(["acc", "desk", "orient"]);
    s = step(w, s);
    expect(s.active).toEqual(["join"]);
    expect(s.arrived.join).toBe(3);
  });
});

describe("code export", () => {
  it("mermaid has every node and labelled edges", () => {
    const m = toMermaid(T("leave"));
    expect(m.startsWith("flowchart TD")).toBe(true);
    expect(m).toContain('dec{"Approved?"}');
    expect(m).toContain('dec -->|"yes"| update');
  });
  it("airflow uses branch operator, merge trigger rule and fork dependencies", () => {
    const py = toAirflow(T("order"));
    expect(py).toContain("BranchPythonOperator(task_id=\"payok\"");
    expect(py).toContain("t_fork >> t_pack");
    expect(py).toContain('trigger_rule="none_failed_min_one_success"'); // end has 2 incoming
  });
  it("bpmn is well-formed XML with gateways and diagram info", () => {
    const doc = parseXml(toBPMN(T("order")));
    expect(doc.querySelector("parsererror")).toBeNull();
    expect(doc.getElementsByTagName("parallelGateway").length).toBe(2);
    expect(doc.getElementsByTagName("exclusiveGateway").length).toBe(1);
    expect(doc.getElementsByTagName("bpmndi:BPMNShape").length).toBe(T("order").nodes.length);
  });
  it("svg is well-formed and escapes text", () => {
    const wf: Workflow = { ...T("leave"), nodes: T("leave").nodes.map((n) => (n.id === "update" ? { ...n, label: "A & B <x>" } : n)) };
    const svg = toSvg(wf);
    expect(parseXml(svg).querySelector("parsererror")).toBeNull();
    expect(svg).toContain("A &amp; B &lt;x&gt;");
  });
});

describe("diff", () => {
  it("detects added, removed and changed nodes and edges", () => {
    const a = T("leave");
    const b: Workflow = {
      ...a, name: "New",
      nodes: [...a.nodes.filter((n) => n.id !== "ok").map((n) => (n.id === "review" ? { ...n, sla: "1 day" } : n)), { id: "x", type: "process", label: "Extra" }],
      edges: a.edges.filter((e) => e.source !== "ok" && e.target !== "ok"),
    };
    const d = diffWorkflows(a, b);
    expect(d.nameChanged).toEqual([a.name, "New"]);
    expect(d.addedNodes.map((n) => n.id)).toEqual(["x"]);
    expect(d.removedNodes.map((n) => n.id)).toEqual(["ok"]);
    expect(d.changedNodes[0].fields).toEqual(["sla"]);
    expect(d.removedEdges.length).toBe(2);
    expect(isEmptyDiff(diffWorkflows(a, a))).toBe(true);
  });
});

describe("import", () => {
  it("accepts JSON, drops unknown fields and assigns a fresh id", () => {
    const w = parseImport(JSON.stringify({ ...T("bug"), evil: 1, nodes: T("bug").nodes.map((n) => ({ ...n, extra: 1 })) }), "bug.json");
    expect(w.workflow_id).not.toBe(T("bug").workflow_id);
    expect(w.source).toBe("imported");
    expect(Object.keys(w.nodes[0])).not.toContain("extra");
  });
  it("accepts YAML", () => {
    const w = parseImport("name: Y\nnodes:\n  - {id: s, type: start, label: S}\n  - {id: e, type: end, label: E}\nedges:\n  - {source: s, target: e}\n", "y.yaml");
    expect(w.nodes.length).toBe(2);
  });
  it("rejects bad files with a clear message", () => {
    expect(() => parseImport("{}", "a.json")).toThrow(/nodes/);
    expect(() => parseImport(JSON.stringify({ nodes: [{ id: "a", type: "wizard", label: "x" }], edges: [] }))).toThrow(/unknown type/);
    expect(() => parseImport("not json at all {")).toThrow();
  });
});
