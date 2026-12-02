"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Circle, Map, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { useAuth } from "@/components/providers/AuthProvider";
import { roadmapApi } from "@/lib/api-client";
import type { RoadmapData } from "@/types/careeros";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { EmptyState, ErrorBanner, LoadingState } from "@/components/ui/States";
import { ProgressBar } from "@/components/ui/ProgressRing";

export default function RoadmapPage() {
  const { profile } = useAuth();
  const [roadmaps, setRoadmaps] = useState<RoadmapData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newMilestonePhase, setNewMilestonePhase] = useState<"weekly" | "monthly">("weekly");
  const [addingMilestone, setAddingMilestone] = useState(false);

  const loadRoadmaps = async () => {
    setError(null);
    try {
      const data = await roadmapApi.list();
      setRoadmaps(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load roadmaps.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    roadmapApi
      .list()
      .then((data) => {
        if (active) setRoadmaps(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load roadmaps.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeRoadmap = roadmaps[0] ?? null;

  const handleCreateRoadmap = async () => {
    setCreating(true);
    setError(null);
    try {
      const targetRole =
        profile?.career_goals?.[0]?.target_role ||
        profile?.profile?.preferred_roles?.[0] ||
        "Software Engineer";
      await roadmapApi.create({
        title: `${targetRole} Preparation Roadmap`,
        target_role: targetRole,
        seed_from_skill_gaps: true,
      });
      await loadRoadmaps();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create roadmap.");
    } finally {
      setCreating(false);
    }
  };

  const handleToggleMilestone = async (milestoneId: number, currentStatus: string) => {
    const nextStatus = currentStatus === "completed" ? "pending" : "completed";
    setError(null);
    try {
      await roadmapApi.updateMilestone(milestoneId, { status: nextStatus });
      await loadRoadmaps();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update milestone.");
    }
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoadmap) return;
    if (newMilestoneTitle.trim().length < 2) {
      setError("Milestone title must be at least 2 characters.");
      return;
    }
    setAddingMilestone(true);
    setError(null);
    try {
      await roadmapApi.addMilestone(activeRoadmap.id, {
        title: newMilestoneTitle.trim(),
        phase_type: newMilestonePhase,
      });
      setNewMilestoneTitle("");
      await loadRoadmaps();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add milestone.");
    } finally {
      setAddingMilestone(false);
    }
  };

  const handleDeleteMilestone = async (milestoneId: number) => {
    setError(null);
    try {
      await roadmapApi.deleteMilestone(milestoneId);
      await loadRoadmaps();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete milestone.");
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <ModuleHeader
          title="Roadmap"
          description="Your structured weekly and monthly preparation plan tailored to your target role and skill gaps."
          actions={
            !activeRoadmap && !loading ? (
              <Button onClick={handleCreateRoadmap} loading={creating}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Generate Starter Roadmap
              </Button>
            ) : undefined
          }
        />

        {loading && <LoadingState label="Loading your career roadmap..." />}
        {error && <ErrorBanner message={error} />}

        {!loading && !activeRoadmap && (
          <EmptyState
            icon={<Map className="h-5 w-5" />}
            title="No roadmap created yet"
            description="Generate a starter roadmap from your active target role and skill gaps, then customize your milestones."
            action={
              <Button onClick={handleCreateRoadmap} loading={creating}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create My Roadmap
              </Button>
            }
          />
        )}

        {!loading && activeRoadmap && (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>{activeRoadmap.title}</CardTitle>
                  <CardDescription>Target Role: {activeRoadmap.target_role}</CardDescription>
                </div>
                <Badge tone="indigo">
                  {activeRoadmap.completed_count} / {activeRoadmap.total_count} Completed
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <ProgressBar
                value={activeRoadmap.progress_pct}
                label={`Overall Progress (${activeRoadmap.progress_pct}%)`}
              />

              <form onSubmit={handleAddMilestone} className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1">
                  <Input
                    label="Add custom milestone"
                    placeholder="e.g., Solve 10 Binary Tree problems"
                    value={newMilestoneTitle}
                    onChange={(e) => setNewMilestoneTitle(e.target.value)}
                  />
                </div>
                <div className="sm:w-36 space-y-1.5">
                  <label htmlFor="phase-select" className="block text-sm font-medium text-slate-700">
                    Cadence
                  </label>
                  <select
                    id="phase-select"
                    value={newMilestonePhase}
                    onChange={(e) => setNewMilestonePhase(e.target.value as "weekly" | "monthly")}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div className="sm:self-end">
                  <Button type="submit" variant="outline" loading={addingMilestone}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add
                  </Button>
                </div>
              </form>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {activeRoadmap.milestones.map((m) => {
                  const isDone = m.status === "completed";
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-slate-50 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleMilestone(m.id, m.status)}
                        className="flex flex-1 items-center gap-3 text-left cursor-pointer"
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-300 shrink-0" />
                        )}
                        <span
                          className={`text-sm font-medium ${
                            isDone ? "line-through text-slate-400" : "text-slate-900"
                          }`}
                        >
                          {m.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <Badge tone={m.phase_type === "weekly" ? "indigo" : "neutral"}>
                          {m.phase_type === "weekly" ? "Weekly" : "Monthly"}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => handleDeleteMilestone(m.id)}
                          aria-label={`Delete ${m.title}`}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
