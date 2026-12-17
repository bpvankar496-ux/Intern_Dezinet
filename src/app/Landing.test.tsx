import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Landing from "./page";
import { clearSession, setSession } from "@/lib/auth";

vi.mock("next/link", () => ({ default: ({ children, href }: any) => <a href={href}>{children}</a> }));

describe("Landing page", () => {
  beforeEach(() => clearSession());

  it("shows the overview and sends visitors to register", () => {
    render(<Landing />);
    expect(screen.getByText(/Watch it become a workflow/)).toBeTruthy();
    expect(screen.getByText("Start building →").getAttribute("href")).toBe("/login?mode=register&next=/dashboard");
    expect(screen.getByText("Sign in").getAttribute("href")).toContain("/login");
  });

  it("sends signed-in users straight to the dashboard", async () => {
    setSession("t", "tester");
    render(<Landing />);
    expect((await screen.findByText("Open dashboard")).getAttribute("href")).toBe("/dashboard");
  });
});
