"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Compass, Target } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { useAuth } from "@/components/providers/AuthProvider";
import { discoverApi, profileApi } from "@/lib/api-client";
import type { DiscoverAnalysis } from "@/types/careeros";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorBanner, LoadingState } from "@/components/ui/States";
import { ProgressBar } from "@/components/ui/ProgressRing";

export default function DiscoverPage() {
  const { refreshProfile } = useAuth();
  const [analysis, setAnalysis] = useState<DiscoverAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settingRole, setSettingRole] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAnalysis = async () => {
    setError(null);
    try {
      const data = await discoverApi.getAnalysis();
      setAnalysis(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load skill-gap analysis.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    discoverApi
      .getAnalysis()
      .then((data) => {
        if (active) setAnalysis(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load skill-gap analysis.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSetTargetRole = async (role: string, missingSkills: string[]) => {
    setSettingRole(role);
    setFeedback(null);
    setError(null);
    try {
      const focus = missingSkills.length
        ? `Bridge ${role} skill gaps: ${missingSkills.slice(0, 3).join(", ")}`
        : `Build portfolio projects for ${role}`;
      await profileApi.setActiveGoal({
        target_role: role,
        learning_goal: focus,
        timeline_months: 6,
      });
      await refreshProfile();
      await loadAnalysis();
      setFeedback(`Updated active target role to ${role}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update target role.");
    } finally {
      setSettingRole(null);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <ModuleHeader
          title="Discover"
          description="Explore career paths aligned with your interests, strengths, and current technical skills."
          actions={
            <Link
              href="/dashboard/profile"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Update Skills &amp; Interests
            </Link>
          }
        />

        {loading && <LoadingState label="Analyzing your skills and career interests..." />}
        {error && <ErrorBanner message={error} />}
        {feedback && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {feedback}
          </div>
        )}

        {!loading && analysis && (
          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Your Interests &amp; Skills</CardTitle>
                <CardDescription>Live data from your student profile</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-2">Career Interests</p>
                  {analysis.career_interests.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {analysis.career_interests.map((interest) => (
                        <Badge key={interest} tone="indigo">
                          {interest}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon={<Compass className="h-5 w-5" />}
                      title="No interests selected"
                      description="Complete onboarding or update your profile to add career interests."
                    />
                  )}
                </div>

                {analysis.active_target_role && (
                  <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-100 text-sm">
                    <p className="text-xs font-medium text-slate-500">Active Target Role</p>
                    <p className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                      <Target className="h-4 w-4 text-indigo-600" />
                      {analysis.active_target_role}
                    </p>
                  </div>
                )}

                <p className="text-xs text-slate-500 leading-relaxed">{analysis.note}</p>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Role Fit &amp; Skill-Gap Analysis</CardTitle>
                  <Badge tone="neutral">Reference Matrix</Badge>
                </div>
                <CardDescription>
                  Ranked deterministically by your career interests and matched skills.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {analysis.roles.map((item) => {
                  const isCurrentTarget = analysis.active_target_role === item.role;
                  return (
                    <div
                      key={item.role}
                      className="rounded-xl border border-slate-200 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-semibold text-slate-900">{item.role}</h4>
                          {item.interest_aligned && (
                            <Badge tone="indigo">Matches Interest</Badge>
                          )}
                          {isCurrentTarget && <Badge tone="emerald">Active Goal</Badge>}
                        </div>
                        <Button
                          size="sm"
                          variant={isCurrentTarget ? "secondary" : "outline"}
                          disabled={isCurrentTarget}
                          loading={settingRole === item.role}
                          onClick={() => handleSetTargetRole(item.role, item.missing_skills)}
                        >
                          {isCurrentTarget ? "Current Goal" : "Set as Target Role"}
                        </Button>
                      </div>

                      <ProgressBar
                        value={item.match_pct}
                        label={`${item.matched_skills.length} of ${item.required_skills.length} core skills matched`}
                      />

                      <div className="flex flex-wrap gap-1.5">
                        {item.matched_skills.map((s) => (
                          <Badge key={s} tone="emerald">
                            ✓ {s}
                          </Badge>
                        ))}
                        {item.missing_skills.map((s) => (
                          <Badge key={s} tone="amber">
                            Missing: {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
