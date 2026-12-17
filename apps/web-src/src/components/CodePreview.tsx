import YAML from "yaml";
import type { Workflow } from "@/types/workflow";
import { toAirflow, toBPMN, toMermaid } from "@/lib/code-export";

export const CODE_FORMATS = ["json", "yaml", "mermaid", "airflow", "bpmn"] as const;
export type CodeFormat = (typeof CODE_FORMATS)[number];

export function render(wf: Workflow, f: CodeFormat) {
  return f === "json" ? JSON.stringify(wf, null, 2) : f === "yaml" ? YAML.stringify(wf)
    : f === "mermaid" ? toMermaid(wf) : f === "airflow" ? toAirflow(wf) : toBPMN(wf);
}

export default function CodePreview({ workflow, format }: { workflow: Workflow; format: CodeFormat }) {
  return <pre className="max-h-[560px] overflow-auto rounded-lg border bg-slate-50 p-4 text-xs text-slate-900">{render(workflow, format)}</pre>;
}
