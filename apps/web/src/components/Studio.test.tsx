import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Studio from "./Studio";
import { setSession } from "@/lib/auth";

const WF = {
  workflow_id: "WF-T1", name: "Order flow", source: "rules",
  nodes: [{ id: "start", type: "start", label: "Start" }, { id: "end", type: "end", label: "End" }],
  edges: [{ source: "start", target: "end" }],
};

vi.mock("next/link", () => ({ default: ({ children }: { children: import("react").ReactNode }) => children }));
vi.mock("./WorkflowCanvas", () => ({ default: () => <div data-testid="canvas" /> }));
vi.mock("@/lib/graphql-client", () => ({
  gql: vi.fn(async (q: string) => {
    if (q.includes("generateWorkflowFromText")) return { generateWorkflowFromText: WF };
    if (q.includes("validateWorkflowGraph")) return { validateWorkflowGraph: { valid: true, errors: [] } };
    if (q.includes("saveWorkflow")) return { saveWorkflow: WF };
    throw new Error("unexpected query");
  }),
}));

async function generated() {
  render(<Studio />);
  fireEvent.change(screen.getByPlaceholderText(/leave request/i), { target: { value: "Verify payment." } });
  fireEvent.click(screen.getByText("Generate Workflow"));
  return screen.findByDisplayValue("Order flow");
}

describe("Studio", () => {
  beforeEach(() => { vi.clearAllMocks(); setSession("t", "tester"); });

  it("generates, shows the valid badge and the canvas", async () => {
    await generated();
    expect(await screen.findByText(/Valid DAG/)).toBeTruthy();
    expect(screen.getByTestId("canvas")).toBeTruthy();
  });

  it("undo and redo restore the workflow name", async () => {
    const input = await generated();
    const undo = screen.getByLabelText("Undo") as HTMLButtonElement;
    const redo = screen.getByLabelText("Redo") as HTMLButtonElement;
    expect(undo.disabled).toBe(true);
    fireEvent.change(input, { target: { value: "Renamed" } });
    expect((screen.getByDisplayValue("Renamed") as HTMLInputElement).value).toBe("Renamed");
    fireEvent.click(undo);
    expect(screen.getByDisplayValue("Order flow")).toBeTruthy();
    fireEvent.click(redo);
    expect(screen.getByDisplayValue("Renamed")).toBeTruthy();
  });

  it("Ctrl+Z undoes when focus is outside text fields", async () => {
    const input = await generated();
    fireEvent.change(input, { target: { value: "Renamed" } });
    (document.activeElement as HTMLElement)?.blur();
    fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    await waitFor(() => expect(screen.getByDisplayValue("Order flow")).toBeTruthy());
  });

  it("template gallery loads a workflow with parallel nodes", async () => {
    render(<Studio />);
    fireEvent.click(await screen.findByText("Employee onboarding"));
    expect(await screen.findByDisplayValue("Employee Onboarding")).toBeTruthy();
    expect(screen.getByText("Unsaved changes")).toBeTruthy();
  });

  it("imports a JSON file", async () => {
    render(<Studio />);
    const file = new File([JSON.stringify(WF)], "flow.json", { type: "application/json" });
    fireEvent.change(screen.getByLabelText("Import file"), { target: { files: [file] } });
    expect(await screen.findByDisplayValue("Order flow")).toBeTruthy();
  });

  it("simulation steps through the workflow", async () => {
    await generated();
    fireEvent.click(screen.getByText("▶ Simulate"));
    fireEvent.click(await screen.findByText("Step →"));
    expect(await screen.findByText(/Workflow finished/)).toBeTruthy();
  });

  it("generate button stays disabled for an empty prompt", () => {
    render(<Studio />);
    expect((screen.getByText("Generate Workflow") as HTMLButtonElement).disabled).toBe(true);
  });
});
