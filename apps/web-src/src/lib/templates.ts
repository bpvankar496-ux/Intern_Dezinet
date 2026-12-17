import raw from "./templates.json";
import type { Workflow } from "@/types/workflow";

export interface Template { key: string; title: string; category: string; description: string; workflow: Workflow }
export const TEMPLATES = raw as unknown as Template[];

export const newId = () => "WF-" + Array.from({ length: 6 }, () => "0123456789ABCDEF"[Math.floor(Math.random() * 16)]).join("");

export const instantiate = (t: Template): Workflow => ({ ...JSON.parse(JSON.stringify(t.workflow)), workflow_id: newId(), source: "template" });
