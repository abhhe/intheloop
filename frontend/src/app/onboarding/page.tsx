"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { profileApi } from "@/lib/api-client";
import { Logo } from "@/components/ui/Logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ErrorBanner, LoadingState } from "@/components/ui/States";
import { ProgressBar } from "@/components/ui/ProgressRing";
import type { SkillItem } from "@/types/careeros";

const INTEREST_OPTIONS = [
  "AI / Machine Learning",
  "Full-Stack Web Development",
  "Backend & Cloud Systems",
  "Data Science & Analytics",
  "Mobile App Development",
  "Cybersecurity",
  "Competitive Programming & DSA",
];

const ROLE_OPTIONS = [
  "AI/ML Engineer",
  "Software Engineer",
  "Full-Stack Developer",
  "Backend Engineer",
  "Data Scientist",
  "Product Engineer",
];

const PROFICIENCY_LEVELS: Record<string, number> = {
  Beginner: 2,
  Intermediate: 3,
  Advanced: 5,
};

export default function OnboardingPage() {
  const router = useRouter();
  const { user, profile, loading, refreshProfile } = useAuth();

  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [collegeName, setCollegeName] = useState(profile?.education?.[0]?.college_name || "");
  const [degree, setDegree] = useState(profile?.education?.[0]?.degree || "B.Tech");
  const [branch, setBranch] = useState(profile?.education?.[0]?.branch || "");
  const [academicYear, setAcademicYear] = useState(profile?.education?.[0]?.academic_year || 2);

  const [skills, setSkills] = useState<SkillItem[]>(
    profile?.skills?.length
      ? profile.skills
      : [{ name: "Python", category: "Language", proficiency: "Intermediate", proficiency_level: 3 }]
  );
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillProficiency, setNewSkillProficiency] = useState("Intermediate");

  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    profile?.career_interests?.length ? profile.career_interests : ["AI / Machine Learning"]
  );
  const [selectedRoles, setSelectedRoles] = useState<string[]>(
    profile?.profile?.preferred_roles?.length ? profile.profile.preferred_roles : ["AI/ML Engineer"]
  );
  const [learningGoal, setLearningGoal] = useState(profile?.career_goals?.[0]?.learning_goal || "");
  const [timelineMonths, setTimelineMonths] = useState(profile?.career_goals?.[0]?.timeline_months || 6);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Loading onboarding..." />
        </div>
      </div>
    );
  }

  const addSkill = () => {
    const clean = newSkillName.trim();
    if (!clean) return;
    if (skills.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      setNewSkillName("");
      return;
    }
    setSkills((prev) => [
      ...prev,
      {
        name: clean,
        category: "Technical",
        proficiency: newSkillProficiency,
        proficiency_level: PROFICIENCY_LEVELS[newSkillProficiency] ?? 2,
      },
    ]);
    setNewSkillName("");
  };

  const removeSkill = (name: string) => {
    setSkills((prev) => prev.filter((s) => s.name !== name));
  };

  const toggleItem = (item: string, list: string[], setter: (v: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((i) => i !== item));
    } else {
      setter([...list, item]);
    }
  };

  const nextStep = () => {
    setError(null);
    if (step === 1) {
      if (!fullName.trim() || !collegeName.trim() || !degree.trim() || !branch.trim()) {
        setError("Please fill in your name, college, degree, and branch.");
        return;
      }
    }
    if (step === 2 && skills.length === 0) {
      setError("Please add at least one technical skill.");
      return;
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedInterests.length === 0 || selectedRoles.length === 0) {
      setError("Select at least one career interest and one preferred role.");
      return;
    }
    if (learningGoal.trim().length < 5) {
      setError("Please describe your current learning goal.");
      return;
    }

    setSubmitting(true);
    try {
      await profileApi.completeOnboarding({
        full_name: fullName.trim(),
        college_name: collegeName.trim(),
        degree: degree.trim(),
        branch: branch.trim(),
        academic_year: academicYear,
        skills,
        career_interests: selectedInterests,
        preferred_roles: selectedRoles,
        learning_goal: learningGoal.trim(),
        timeline_months: timelineMonths,
      });
      await refreshProfile();
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save onboarding details.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <Logo />
          <span className="text-xs font-semibold text-slate-500">Step {step} of 3</span>
        </div>

        <div className="mb-6">
          <ProgressBar value={Math.round((step / 3) * 100)} label="Onboarding Progress" />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">
              {step === 1 && "Academic Background"}
              {step === 2 && "Technical Skills & Proficiency"}
              {step === 3 && "Career Interests & Goals"}
            </CardTitle>
            <CardDescription>
              {step === 1 && "Tell us where you are in your college journey."}
              {step === 2 && "Add the languages, frameworks, or CS topics you currently know."}
              {step === 3 && "Choose the roles you are aiming for. You can update this anytime."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4">
                <ErrorBanner message={error} />
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {step === 1 && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                    <Input
                      label="Email"
                      value={user.email}
                      disabled
                      className="bg-slate-50 text-slate-500"
                    />
                  </div>
                  <Input
                    label="College / University name"
                    placeholder="e.g., NIT Warangal"
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    required
                  />
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Input
                      label="Degree"
                      placeholder="B.Tech / B.E. / B.Sc"
                      value={degree}
                      onChange={(e) => setDegree(e.target.value)}
                      required
                    />
                    <Input
                      label="Branch / Major"
                      placeholder="e.g., CSE"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      required
                    />
                    <div className="space-y-1.5">
                      <label
                        htmlFor="academic-year"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Academic year
                      </label>
                      <select
                        id="academic-year"
                        value={academicYear}
                        onChange={(e) => setAcademicYear(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      >
                        {[1, 2, 3, 4].map((yr) => (
                          <option key={yr} value={yr}>
                            Year {yr}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button type="button" onClick={nextStep}>
                      Continue
                    </Button>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="flex-1">
                      <Input
                        label="Add a skill"
                        placeholder="e.g., C, TypeScript, SQL, PyTorch"
                        value={newSkillName}
                        onChange={(e) => setNewSkillName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSkill();
                          }
                        }}
                      />
                    </div>
                    <div className="sm:w-44 space-y-1.5">
                      <label
                        htmlFor="skill-proficiency"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Proficiency
                      </label>
                      <select
                        id="skill-proficiency"
                        value={newSkillProficiency}
                        onChange={(e) => setNewSkillProficiency(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                    <div className="sm:self-end">
                      <Button type="button" variant="outline" onClick={addSkill} className="w-full">
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-500">
                      Your Skills ({skills.length})
                    </p>
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50">
                      {skills.map((s) => (
                        <div
                          key={s.name}
                          className="flex items-center justify-between px-4 py-2.5 text-sm"
                        >
                          <div>
                            <span className="font-medium text-slate-900">{s.name}</span>
                            <span className="ml-2 text-xs text-slate-500">{s.proficiency}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeSkill(s.name)}
                            aria-label={`Remove ${s.name}`}
                            className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-between pt-2">
                    <Button type="button" variant="outline" onClick={() => setStep(1)}>
                      Back
                    </Button>
                    <Button type="button" onClick={nextStep}>
                      Continue
                    </Button>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-slate-700">Career Interests</p>
                    <div className="flex flex-wrap gap-2">
                      {INTEREST_OPTIONS.map((item) => {
                        const active = selectedInterests.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() =>
                              toggleItem(item, selectedInterests, setSelectedInterests)
                            }
                            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              active
                                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-medium text-slate-700">Preferred Career Roles</p>
                    <div className="flex flex-wrap gap-2">
                      {ROLE_OPTIONS.map((role) => {
                        const active = selectedRoles.includes(role);
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => toggleItem(role, selectedRoles, setSelectedRoles)}
                            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              active
                                ? "border-slate-900 bg-slate-900 text-white"
                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {role}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="learning-goal"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Primary Learning Goal
                    </label>
                    <textarea
                      id="learning-goal"
                      rows={3}
                      placeholder="e.g., Master DSA Trees & Graphs and build 2 AI/ML projects before summer internships."
                      value={learningGoal}
                      onChange={(e) => setLearningGoal(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="timeline-months"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Target Timeline
                    </label>
                    <select
                      id="timeline-months"
                      value={timelineMonths}
                      onChange={(e) => setTimelineMonths(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value={3}>3 Months (1 Semester Sprint)</option>
                      <option value={6}>6 Months</option>
                      <option value={12}>12 Months</option>
                    </select>
                  </div>

                  <div className="flex justify-between pt-2">
                    <Button type="button" variant="outline" onClick={() => setStep(2)}>
                      Back
                    </Button>
                    <Button type="submit" loading={submitting}>
                      Complete Setup &amp; Open Dashboard
                    </Button>
                  </div>
                </>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
