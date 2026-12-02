"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, GraduationCap, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { learnApi } from "@/lib/api-client";
import type { LearningProgressItem, LearningResource } from "@/types/careeros";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { EmptyState, ErrorBanner, LoadingState } from "@/components/ui/States";
import { ProgressBar } from "@/components/ui/ProgressRing";

export default function LearnPage() {
  const [filter, setFilter] = useState<string>("All");
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [progressList, setProgressList] = useState<LearningProgressItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [topic, setTopic] = useState("");
  const [track, setTrack] = useState("DSA");
  const [adding, setAdding] = useState(false);

  const loadData = async (selectedTrack: string) => {
    setError(null);
    try {
      const [resList, progList] = await Promise.all([
        learnApi.listResources(selectedTrack),
        learnApi.listProgress(),
      ]);
      setResources(resList);
      setProgressList(progList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load learning data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([learnApi.listResources(filter), learnApi.listProgress()])
      .then(([resList, progList]) => {
        if (active) {
          setResources(resList);
          setProgressList(progList);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load learning data.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (topic.trim().length < 2) {
      setError("Topic name must be at least 2 characters.");
      return;
    }
    setAdding(true);
    setError(null);
    try {
      await learnApi.createProgress({
        topic: topic.trim(),
        track,
        status: "in_progress",
        progress_pct: 25,
      });
      setTopic("");
      await loadData(filter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add learning topic.");
    } finally {
      setAdding(false);
    }
  };

  const handleTrackResource = async (res: LearningResource) => {
    setError(null);
    try {
      await learnApi.createProgress({
        resource_id: res.id,
        topic: res.title,
        track: res.track,
        status: "in_progress",
        progress_pct: 20,
      });
      await loadData(filter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start tracking resource.");
    }
  };

  const handleToggleComplete = async (item: LearningProgressItem) => {
    setError(null);
    const nextStatus = item.status === "completed" ? "in_progress" : "completed";
    const nextPct = nextStatus === "completed" ? 100 : 50;
    try {
      await learnApi.updateProgress(item.id, { status: nextStatus, progress_pct: nextPct });
      await loadData(filter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update learning progress.");
    }
  };

  const handleDeleteProgress = async (id: number) => {
    setError(null);
    try {
      await learnApi.deleteProgress(id);
      await loadData(filter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete learning entry.");
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <ModuleHeader
          title="Learn & Upskill"
          description="Track your DSA topics, technical courses, and curated learning resources."
        />

        {error && <ErrorBanner message={error} />}
        {loading && <LoadingState label="Loading learning resources and progress..." />}

        {!loading && (
          <>
            {/* Personal Learning Progress Tracker */}
            <Card>
              <CardHeader>
                <CardTitle>Your Learning Tracker</CardTitle>
                <CardDescription>
                  Log DSA topics or courses you are studying. Persisted to your account.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleAddTopic} className="flex flex-col sm:flex-row gap-2.5">
                  <div className="flex-1">
                    <Input
                      label="Topic or course"
                      placeholder="e.g., DSA: Trees & Graphs, NumPy Basics"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                    />
                  </div>
                  <div className="sm:w-44 space-y-1.5">
                    <label htmlFor="learn-track" className="block text-sm font-medium text-slate-700">
                      Track
                    </label>
                    <select
                      id="learn-track"
                      value={track}
                      onChange={(e) => setTrack(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                    >
                      <option value="DSA">DSA</option>
                      <option value="AI/ML">AI/ML</option>
                      <option value="Web Development">Web Development</option>
                      <option value="Core CS">Core CS</option>
                    </select>
                  </div>
                  <div className="sm:self-end">
                    <Button type="submit" loading={adding}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Track Topic
                    </Button>
                  </div>
                </form>

                {progressList.length > 0 ? (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {progressList.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex-1 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-slate-900">{item.topic}</span>
                            <Badge tone="neutral">{item.track}</Badge>
                            {item.status === "completed" && (
                              <Badge tone="emerald">Completed</Badge>
                            )}
                          </div>
                          <ProgressBar value={item.progress_pct} />
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant={item.status === "completed" ? "outline" : "secondary"}
                            onClick={() => handleToggleComplete(item)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {item.status === "completed" ? "Reopen" : "Mark Complete"}
                          </Button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProgress(item.id)}
                            aria-label={`Delete ${item.topic}`}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={<GraduationCap className="h-5 w-5" />}
                    title="No learning topics tracked yet"
                    description="Add a DSA topic above or click 'Track' on any curated resource below."
                  />
                )}
              </CardContent>
            </Card>

            {/* Curated Resources */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-slate-900">Curated Resource Catalog</h2>
                <div className="flex flex-wrap gap-2">
                  {["All", "AI/ML", "DSA", "Web Development"].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFilter(tab)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                        filter === tab
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {resources.map((item) => (
                  <Card key={item.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="indigo">{item.track}</Badge>
                        <Badge tone="neutral">{item.difficulty}</Badge>
                      </div>
                      <CardTitle className="mt-3 flex items-start gap-2">
                        <GraduationCap className="h-4 w-4 text-indigo-600 shrink-0 mt-1" />
                        <span>{item.title}</span>
                      </CardTitle>
                      <CardDescription>{item.resource_type}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center justify-between gap-2">
                      {item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                        >
                          Open
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">No external link</span>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleTrackResource(item)}
                      >
                        Track
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
