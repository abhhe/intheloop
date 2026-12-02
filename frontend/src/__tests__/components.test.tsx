import React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { EmptyState, ErrorBanner, LoadingState } from "@/components/ui/States";
import { ProgressBar, ProgressRing } from "@/components/ui/ProgressRing";

describe("CareerOS UI Design System & Accessibility", () => {
  it("renders Button and disables when loading", () => {
    render(<Button loading>Saving</Button>);
    const btn = screen.getByRole("button", { name: /saving/i });
    expect(btn).toBeDisabled();
  });

  it("supports accessible Input labels, errors, and password toggle", () => {
    render(
      <Input
        label="Password"
        type="password"
        error="Password must be at least 8 characters."
      />
    );
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Password must be at least 8 characters.");

    const toggle = screen.getByRole("button", { name: "Show password" });
    fireEvent.click(toggle);
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();
  });

  it("renders LoadingState, EmptyState, and ErrorBanner cleanly", () => {
    render(
      <div>
        <LoadingState label="Loading modules..." />
        <EmptyState
          icon={<span>*</span>}
          title="No projects"
          description="Create your first project."
        />
        <ErrorBanner message="Network error occurred" />
      </div>
    );
    expect(screen.getByText("Loading modules...")).toBeInTheDocument();
    expect(screen.getByText("No projects")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Network error occurred");
  });

  it("clamps ProgressRing and ProgressBar values between 0 and 100", () => {
    render(
      <div>
        <ProgressRing value={140} label="Readiness" />
        <ProgressBar value={-10} label="Skill Match" />
      </div>
    );
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText("0%")).toBeInTheDocument();
  });
});


import { handleDemoRequest } from "@/lib/demo-fallback";

describe("Offline Demo Fallback Mode", () => {
  it("serves valid demo data across all eight modules when backend is offline", () => {
    expect((handleDemoRequest("/api/v1/dashboard/summary") as { stats: { readiness_score: number } }).stats.readiness_score).toBe(85);
    expect((handleDemoRequest("/api/v1/discover/analysis") as { roles: unknown[] }).roles.length).toBeGreaterThan(0);
    expect((handleDemoRequest("/api/v1/roadmap") as unknown[]).length).toBeGreaterThan(0);
    expect((handleDemoRequest("/api/v1/learn/resources") as unknown[]).length).toBeGreaterThan(0);
    expect((handleDemoRequest("/api/v1/projects") as unknown[]).length).toBeGreaterThan(0);
    expect((handleDemoRequest("/api/v1/opportunities") as unknown[]).length).toBeGreaterThan(0);
    expect((handleDemoRequest("/api/v1/identity/resumes") as unknown[]).length).toBeGreaterThan(0);
    expect((handleDemoRequest("/api/v1/jobs") as unknown[]).length).toBeGreaterThan(0);
    expect((handleDemoRequest("/api/v1/agent/overview") as { next_best_action: { title: string } }).next_best_action.title).toBeTruthy();
  });
});
