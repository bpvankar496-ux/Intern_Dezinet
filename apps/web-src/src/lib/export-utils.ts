import YAML from "yaml";
import type { Workflow } from "@/types/workflow";
import { toAirflow, toBPMN, toMermaid } from "./code-export";
import { svgToPng, toSvg } from "./svg-export";

export function download(name: string, data: string | Blob, mime: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: mime }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const EXPORTS = ["JSON", "YAML", "Mermaid", "Airflow DAG (Python)", "BPMN 2.0", "SVG image", "PNG image"] as const;
export type ExportKind = (typeof EXPORTS)[number];

export async function exportAs(kind: ExportKind, wf: Workflow) {
  const base = wf.workflow_id;
  switch (kind) {
    case "JSON": return download(`${base}.json`, JSON.stringify(wf, null, 2), "application/json");
    case "YAML": return download(`${base}.yaml`, YAML.stringify(wf), "text/yaml");
    case "Mermaid": return download(`${base}.mmd`, toMermaid(wf), "text/plain");
    case "Airflow DAG (Python)": return download(`${base}_dag.py`, toAirflow(wf), "text/x-python");
    case "BPMN 2.0": return download(`${base}.bpmn`, toBPMN(wf), "application/xml");
    case "SVG image": return download(`${base}.svg`, toSvg(wf), "image/svg+xml");
    case "PNG image": return download(`${base}.png`, await svgToPng(toSvg(wf)), "image/png");
  }
}
