"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { useAuth } from "@/components/providers/AuthProvider";
import { profileApi } from "@/lib/api-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/States";
import type { SkillItem } from "@/types/careeros";

export default function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  if (!profile) {
    return (
      <AppShell>
        <ModuleHeader
          title="Student Profile"
          description="Manage your academic details, technical skills, and professional links."
        />
      </AppShell>
    );
  }
  return <ProfileForm key={profile.id} profile={profile} refreshProfile={refreshProfile} />;
}

function ProfileForm({
  profile,
  refreshProfile,
}: {
  profile: NonNullable<ReturnType<typeof useAuth>["profile"]>;
  refreshProfile: ReturnType<typeof useAuth>["refreshProfile"];
}) {
  const [fullName, setFullName] = useState(profile.full_name);
  const [headline, setHeadline] = useState(profile.profile.headline || "");
  const [bio, setBio] = useState(profile.profile.bio || "");
  const [githubUsername, setGithubUsername] = useState(profile.profile.github_username || "");
  const [linkedinUrl, setLinkedinUrl] = useState(profile.profile.linkedin_url || "");
  const [portfolioUrl, setPortfolioUrl] = useState(profile.profile.portfolio_url || "");

  const [collegeName, setCollegeName] = useState(profile.education[0]?.college_name || "");
  const [degree, setDegree] = useState(profile.education[0]?.degree || "");
  const [branch, setBranch] = useState(profile.education[0]?.branch || "");
  const [academicYear, setAcademicYear] = useState(profile.education[0]?.academic_year || 2);

  const [skills, setSkills] = useState<SkillItem[]>(profile.skills);
  const [newSkill, setNewSkill] = useState("");
  const [newProficiency, setNewProficiency] = useState("Intermediate");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const addSkill = () => {
    const clean = newSkill.trim();
    if (!clean || skills.some((s) => s.name.toLowerCase() === clean.toLowerCase())) return;
    const levelMap: Record<string, number> = { Beginner: 2, Intermediate: 3, Advanced: 5 };
    setSkills((prev) => [
      ...prev,
      {
        name: clean,
        category: "Technical",
        proficiency: newProficiency,
        proficiency_level: levelMap[newProficiency] ?? 2,
      },
    ]);
    setNewSkill("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      await profileApi.updateMyProfile({
        full_name: fullName.trim(),
        headline: headline.trim(),
        bio: bio.trim(),
        github_username: githubUsername.trim(),
        linkedin_url: linkedinUrl.trim(),
        portfolio_url: portfolioUrl.trim(),
        education:
          collegeName.trim() && degree.trim() && branch.trim()
            ? {
                college_name: collegeName.trim(),
                degree: degree.trim(),
                branch: branch.trim(),
                academic_year: academicYear,
              }
            : undefined,
        skills,
      });
      await refreshProfile();
      setSuccess("Your student profile has been saved to the database.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <ModuleHeader
          title="Student Profile"
          description="Manage your academic details, technical skills, and professional links."
        />

        {error && <ErrorBanner message={error} />}
        {success && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {success}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal &amp; Links</CardTitle>
              <CardDescription>Persisted directly to your CareerOS account</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Input
                label="Headline"
                placeholder="e.g., 2nd Year CSE • Aspiring AI/ML Engineer"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
              />
              <Input
                label="GitHub username"
                placeholder="e.g., octocat"
                value={githubUsername}
                onChange={(e) => setGithubUsername(e.target.value)}
              />
              <Input
                label="LinkedIn URL"
                placeholder="https://linkedin.com/in/..."
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
              />
              <Input
                label="Portfolio URL"
                placeholder="https://yourportfolio.dev"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
              />
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="bio" className="block text-sm font-medium text-slate-700">
                  Short Bio
                </label>
                <textarea
                  id="bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Education</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="College"
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
              />
              <Input label="Degree" value={degree} onChange={(e) => setDegree(e.target.value)} />
              <Input label="Branch" value={branch} onChange={(e) => setBranch(e.target.value)} />
              <div className="space-y-1.5">
                <label htmlFor="prof-year" className="block text-sm font-medium text-slate-700">
                  Academic Year
                </label>
                <select
                  id="prof-year"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                >
                  {[1, 2, 3, 4].map((y) => (
                    <option key={y} value={y}>
                      Year {y}
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Technical Skills</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1">
                  <Input
                    label="Add skill"
                    placeholder="e.g., Python, React, SQL"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                  />
                </div>
                <div className="sm:w-44 space-y-1.5">
                  <label htmlFor="prof-level" className="block text-sm font-medium text-slate-700">
                    Proficiency
                  </label>
                  <select
                    id="prof-level"
                    value={newProficiency}
                    onChange={(e) => setNewProficiency(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div className="sm:self-end">
                  <Button type="button" variant="outline" onClick={addSkill}>
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </div>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {skills.map((s) => (
                  <div key={s.name} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span>
                      <strong className="text-slate-900">{s.name}</strong>{" "}
                      <span className="text-xs text-slate-500">({s.proficiency})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSkills((prev) => prev.filter((x) => x.name !== s.name))}
                      aria-label={`Remove ${s.name}`}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" size="lg" loading={saving}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
