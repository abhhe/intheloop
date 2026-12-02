"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Briefcase,
  Compass,
  FolderGit2,
  Map,
  Target,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { dashboardApi } from "@/lib/api-client";
import type { DashboardSummary } from "@/types/careeros";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar, ProgressRing } from "@/components/ui/ProgressRing";
import { EmptyState, ErrorBanner, LoadingState } from "@/components/ui/States";

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await dashboardApi.getSummary();
        if (active) setSummary(data);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard summary.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const profile = summary?.profile;
  const activeGoal = profile?.career_goals?.find((g) => g.status === "active") ?? profile?.career_goals?.[0];
  const primaryEdu = profile?.education?.[0];

  return (
    <AppShell>
      <div className="space-y-6">
        {loading && <LoadingState label="Loading your student career summary..." />}
        {error && <ErrorBanner message={error} />}

        {!loading && !error && summary && profile && (
          <>
            {/* Welcome & Readiness Banner */}
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="indigo">Authenticated Student Workspace</Badge>
                  {!profile.onboarding_completed && (
                    <Badge tone="amber">Onboarding Incomplete</Badge>
                  )}
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Welcome back, {profile.full_name}
                </h1>
                <p className="text-sm text-slate-600">
                  {primaryEdu
                    ? `${primaryEdu.degree} in ${primaryEdu.branch} • Year ${primaryEdu.academic_year} • ${primaryEdu.college_name}`
                    : "Complete your academic details to unlock tailored career guidance."}
                </p>
              </div>

              <div className="flex items-center gap-6">
                <ProgressRing value={summary.stats.readiness_score} label="Profile Readiness" />
                <div className="flex flex-col gap-2">
                  <Link
                    href="/dashboard/agent"
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
                  >
                    <Bot className="h-4 w-4" aria-hidden="true" />
                    Open AI Agent
                  </Link>
                  <Link
                    href="/dashboard/profile"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit Profile
                  </Link>
                </div>
              </div>
            </div>

            {/* Key Metrics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="pt-5">
                  <p className="text-xs font-medium text-slate-500">Verified Skills</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {summary.stats.skills_count}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Tracked in your profile</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-5">
                  <p className="text-xs font-medium text-slate-500">Roadmap Milestones</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {summary.stats.roadmap_completed} / {summary.stats.roadmap_total}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Completed milestones</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-5">
                  <p className="text-xs font-medium text-slate-500">Projects</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {summary.stats.projects_count}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Saved in Build &amp; Showcase</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-5">
                  <p className="text-xs font-medium text-slate-500">Saved Opportunities</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {summary.stats.saved_opportunities_count}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Tracked applications</p>
                </CardContent>
              </Card>
            </div>

            {/* Goal + Skills */}
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                      Current Career Goal
                    </CardTitle>
                    {activeGoal && (
                      <Badge tone="emerald">{activeGoal.timeline_months}-Month Plan</Badge>
                    )}
                  </div>
                  <CardDescription>
                    Your active target role and learning focus stored in CareerOS.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {activeGoal ? (
                    <div className="space-y-3">
                      <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                          Target Role
                        </p>
                        <p className="mt-1 text-base font-semibold text-slate-900">
                          {activeGoal.target_role}
                        </p>
                        <p className="mt-2 text-sm text-slate-600">{activeGoal.learning_goal}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {profile.career_interests.map((interest) => (
                          <Badge key={interest} tone="neutral">
                            {interest}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <EmptyState
                      icon={<Target className="h-5 w-5" />}
                      title="No career goal set yet"
                      description="Complete onboarding or update your profile to define your target role."
                      action={
                        <Link
                          href="/onboarding"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                        >
                          Set Career Goal
                        </Link>
                      }
                    />
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Skill Progress</CardTitle>
                  <CardDescription>Self-reported &amp; verified skills</CardDescription>
                </CardHeader>
                <CardContent>
                  {profile.skills.length > 0 ? (
                    <div className="space-y-3.5">
                      {profile.skills.slice(0, 5).map((skill) => (
                        <ProgressBar
                          key={skill.name}
                          label={`${skill.name} (${skill.proficiency})`}
                          value={skill.proficiency_level * 20}
                        />
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon={<Compass className="h-5 w-5" />}
                      title="No skills added"
                      description="Add your programming languages and tools in your profile."
                    />
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Recommended Next Actions + Recent Activity */}
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>CareerOS Module Shortcuts</CardTitle>
                  <CardDescription>
                    Jump directly into any connected CareerOS module.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    {
                      title: "Review Role & Skill Gaps",
                      desc: "Compare your current skills against your target role.",
                      href: "/dashboard/discover",
                      icon: Compass,
                    },
                    {
                      title: "Explore Weekly Roadmap",
                      desc: "Check your structured learning milestones.",
                      href: "/dashboard/roadmap",
                      icon: Map,
                    },
                    {
                      title: "Plan a Portfolio Project",
                      desc: "Turn your current skills into a GitHub showcase.",
                      href: "/dashboard/build",
                      icon: FolderGit2,
                    },
                    {
                      title: "Check Internship Readiness",
                      desc: "Track applications and review eligibility.",
                      href: "/dashboard/jobs",
                      icon: Briefcase,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-indigo-200 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900">{item.title}</p>
                            <p className="text-xs text-slate-500">{item.desc}</p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      </Link>
                    );
                  })}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Account Activity</CardTitle>
                  <CardDescription>Live events persisted in your database</CardDescription>
                </CardHeader>
                <CardContent>
                  {summary.recent_activity.length > 0 ? (
                    <ul className="divide-y divide-slate-100">
                      {summary.recent_activity.map((act) => (
                        <li key={act.id} className="py-3 flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-medium text-slate-900">{act.action}</p>
                            {act.details && (
                              <p className="text-xs text-slate-500 mt-0.5">{act.details}</p>
                            )}
                          </div>
                          <Badge tone="neutral">{act.module_name}</Badge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-slate-500">No activity recorded yet.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
