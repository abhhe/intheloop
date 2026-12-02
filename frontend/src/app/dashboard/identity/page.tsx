"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Download,
  FileText,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { useAuth } from "@/components/providers/AuthProvider";
import { identityApi } from "@/lib/api-client";
import type { LinkedInGuidance, ResumeItem } from "@/types/careeros";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { EmptyState, ErrorBanner, LoadingState } from "@/components/ui/States";

export default function IdentityPage() {
  const { profile, refreshProfile } = useAuth();
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [linkedin, setLinkedin] = useState<LinkedInGuidance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [resumeTitle, setResumeTitle] = useState("Primary Student Resume");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);

  const [linkedinUrl, setLinkedinUrl] = useState(profile?.profile?.linkedin_url || "");
  const [headline, setHeadline] = useState(profile?.profile?.headline || "");
  const [savingLinkedin, setSavingLinkedin] = useState(false);

  const reloadIdentity = async () => {
    setError(null);
    try {
      const [resList, liData] = await Promise.all([
        identityApi.listResumes(),
        identityApi.getLinkedIn(),
      ]);
      setResumes(resList);
      setLinkedin(liData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load identity data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([identityApi.listResumes(), identityApi.getLinkedIn()])
      .then(([resList, liData]) => {
        if (active) {
          setResumes(resList);
          setLinkedin(liData);
          if (liData.linkedin_url) setLinkedinUrl(liData.linkedin_url);
          if (liData.headline) setHeadline(liData.headline);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load identity data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (!selectedFile) {
      setError("Please select a .pdf, .txt, or .md resume file.");
      return;
    }
    setUploading(true);
    try {
      await identityApi.uploadResume(selectedFile, resumeTitle.trim() || "Primary Resume");
      setSelectedFile(null);
      setFeedback("Resume uploaded securely.");
      await reloadIdentity();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload resume.");
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (id: number) => {
    setAnalyzingId(id);
    setError(null);
    try {
      await identityApi.analyzeResume(id);
      await reloadIdentity();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze resume.");
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleDownload = async (r: ResumeItem) => {
    setError(null);
    try {
      await identityApi.downloadResume(r.id, r.file_name || "resume.pdf");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download resume.");
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    try {
      await identityApi.deleteResume(id);
      await reloadIdentity();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete resume.");
    }
  };

  const handleSaveLinkedin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSavingLinkedin(true);
    try {
      const updated = await identityApi.updateLinkedIn({
        linkedin_url: linkedinUrl.trim(),
        headline: headline.trim() || undefined,
      });
      setLinkedin(updated);
      await refreshProfile();
      setFeedback("LinkedIn profile URL and headline saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid LinkedIn URL.");
    } finally {
      setSavingLinkedin(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <ModuleHeader
          title="Professional Identity"
          description="Upload and analyze your resume, strengthen bullet points, and align your LinkedIn profile."
        />

        {error && <ErrorBanner message={error} />}
        {feedback && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {feedback}
          </div>
        )}
        {loading && <LoadingState label="Loading your resumes and LinkedIn guidance..." />}

        {!loading && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Resume Management & Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-indigo-600" />
                  Resume Management &amp; Analysis
                </CardTitle>
                <CardDescription>
                  Supported formats: .pdf, .txt, .md (max 2 MB)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <form onSubmit={handleUpload} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <Input
                    label="Resume label"
                    value={resumeTitle}
                    onChange={(e) => setResumeTitle(e.target.value)}
                    required
                  />
                  <div className="space-y-1.5">
                    <label htmlFor="resume-file" className="block text-sm font-medium text-slate-700">
                      Select file
                    </label>
                    <input
                      id="resume-file"
                      type="file"
                      accept=".pdf,.txt,.md"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
                    />
                  </div>
                  <Button type="submit" size="sm" loading={uploading}>
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    Upload Resume
                  </Button>
                </form>

                {resumes.length === 0 ? (
                  <EmptyState
                    icon={<FileText className="h-5 w-5" />}
                    title="No resumes uploaded"
                    description="Upload your resume above to run section checks and role skill-gap analysis."
                  />
                ) : (
                  <div className="space-y-4">
                    {resumes.map((r) => (
                      <div key={r.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{r.title}</p>
                            <p className="text-xs text-slate-500">
                              {r.file_name} • {Math.max(1, Math.round(r.file_size / 1024))} KB
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              loading={analyzingId === r.id}
                              onClick={() => handleAnalyze(r.id)}
                            >
                              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                              Analyze
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleDownload(r)}>
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <button
                              type="button"
                              onClick={() => handleDelete(r.id)}
                              aria-label={`Delete ${r.title}`}
                              className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {r.latest_analysis && (
                          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-2.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-800">
                                Target: {r.latest_analysis.target_role}
                              </span>
                              <Badge tone="neutral">Deterministic Fallback</Badge>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              {Object.entries(r.latest_analysis.detected_sections).map(
                                ([sec, ok]) => (
                                  <span
                                    key={sec}
                                    className="inline-flex items-center gap-1 text-slate-700"
                                  >
                                    {ok ? (
                                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                    ) : (
                                      <Circle className="h-3.5 w-3.5 text-slate-300" />
                                    )}
                                    {sec}
                                  </span>
                                )
                              )}
                            </div>

                            {r.latest_analysis.improvement_suggestions.length > 0 && (
                              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                                {r.latest_analysis.improvement_suggestions.map((s, i) => (
                                  <li key={i}>{s}</li>
                                ))}
                              </ul>
                            )}

                            {r.latest_analysis.bullet_rewrites.length > 0 && (
                              <div className="pt-1 border-t border-slate-200 text-slate-600 space-y-1">
                                <p className="font-semibold text-slate-800">Bullet Clarity Tips:</p>
                                {r.latest_analysis.bullet_rewrites.map((b, i) => (
                                  <p key={i}>• {b}</p>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* LinkedIn Profile & Guidance */}
            <Card>
              <CardHeader>
                <CardTitle>LinkedIn &amp; Professional Profile</CardTitle>
                <CardDescription>
                  Validate your LinkedIn URL and review profile suggestions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <form onSubmit={handleSaveLinkedin} className="space-y-3.5">
                  <Input
                    label="LinkedIn profile URL"
                    placeholder="https://linkedin.com/in/your-handle"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    required
                  />
                  <Input
                    label="Professional headline"
                    placeholder="e.g., 2nd Year CSE • Python & AI/ML"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                  />
                  <Button type="submit" loading={savingLinkedin}>
                    Save LinkedIn Details
                  </Button>
                </form>

                {linkedin && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Profile Suggestions
                    </p>
                    <ul className="list-disc pl-4 space-y-1.5 text-slate-700 text-xs sm:text-sm">
                      {linkedin.suggestions.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                    <p className="text-xs text-slate-500 pt-1">{linkedin.note}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
