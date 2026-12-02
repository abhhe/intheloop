"use client";

import React, { useEffect, useState } from "react";
import {
  Briefcase,
  ExternalLink,
  Info,
  MessageSquare,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { jobsApi } from "@/lib/api-client";
import type {
  ApplicationStatus,
  InterviewPrepData,
  JobApplicationItem,
  JobListing,
} from "@/types/careeros";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { EmptyState, ErrorBanner, LoadingState } from "@/components/ui/States";
import { ProgressBar } from "@/components/ui/ProgressRing";

const STATUS_OPTIONS: Array<{ value: ApplicationStatus; label: string }> = [
  { value: "saved", label: "Saved" },
  { value: "applied", label: "Applied" },
  { value: "assessment", label: "Assessment" },
  { value: "interview", label: "Interview" },
  { value: "offer", label: "Offer" },
  { value: "rejected", label: "Rejected" },
];

export default function JobsPage() {
  const [tab, setTab] = useState<"discover" | "tracker">("discover");
  const [listings, setListings] = useState<JobListing[]>([]);
  const [applications, setApplications] = useState<JobApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [workModeFilter, setWorkModeFilter] = useState("all");

  // Interview prep
  const [prepData, setPrepData] = useState<InterviewPrepData | null>(null);
  const [prepLoadingId, setPrepLoadingId] = useState<number | null>(null);

  // Manual Application Form
  const [company, setCompany] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [location, setLocation] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [appStatus, setAppStatus] = useState<ApplicationStatus>("applied");
  const [appliedAt, setAppliedAt] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [notes, setNotes] = useState("");
  const [submittingApp, setSubmittingApp] = useState(false);

  const reloadData = async () => {
    setError(null);
    try {
      const [jobsList, appsList] = await Promise.all([
        jobsApi.list({
          q: searchQuery.trim() || undefined,
          opportunity_type: typeFilter,
          work_mode: workModeFilter,
        }),
        jobsApi.listApplications(),
      ]);
      setListings(jobsList);
      setApplications(appsList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load internships and jobs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      jobsApi.list({
        q: searchQuery.trim() || undefined,
        opportunity_type: typeFilter,
        work_mode: workModeFilter,
      }),
      jobsApi.listApplications(),
    ])
      .then(([jobsList, appsList]) => {
        if (active) {
          setListings(jobsList);
          setApplications(appsList);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load internships and jobs.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchQuery, typeFilter, workModeFilter]);

  const handleTrackOpportunity = async (job: JobListing, status: ApplicationStatus) => {
    setError(null);
    setFeedback(null);
    try {
      await jobsApi.createApplication({ opportunity_id: job.id, status });
      setFeedback(`Updated '${job.title}' to ${status}.`);
      await reloadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update application.");
    }
  };

  const handleInterviewPrep = async (jobId: number) => {
    setPrepLoadingId(jobId);
    setError(null);
    try {
      const data = await jobsApi.interviewPrep(jobId);
      setPrepData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate interview prep.");
    } finally {
      setPrepLoadingId(null);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (company.trim().length < 2 || roleTitle.trim().length < 2) {
      setError("Company name and role title must each be at least 2 characters.");
      return;
    }
    setSubmittingApp(true);
    try {
      await jobsApi.createApplication({
        custom_company: company.trim(),
        custom_role: roleTitle.trim(),
        custom_location: location.trim() || undefined,
        external_url: externalUrl.trim() || undefined,
        status: appStatus,
        applied_at: appliedAt || undefined,
        follow_up_date: followUpDate || undefined,
        notes: notes.trim() || undefined,
      });
      setCompany("");
      setRoleTitle("");
      setLocation("");
      setExternalUrl("");
      setAppliedAt("");
      setFollowUpDate("");
      setNotes("");
      setFeedback("Application recorded in your tracker.");
      await reloadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save application.");
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleUpdateAppStatus = async (appId: number, nextStatus: ApplicationStatus) => {
    setError(null);
    try {
      await jobsApi.updateApplication(appId, { status: nextStatus });
      await reloadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    }
  };

  const handleDeleteApp = async (appId: number) => {
    setError(null);
    try {
      await jobsApi.deleteApplication(appId);
      await reloadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete application.");
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <ModuleHeader
          title="Internships & Jobs"
          description="Discover matched roles, track applications across every stage, and practice role-specific interviews."
        />

        <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs sm:text-sm text-indigo-950">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600" aria-hidden="true" />
          <span>
            <strong>Transparency Notice:</strong> Match scores and interview questions are grounded
            in your saved CareerOS skills and projects. Listings marked <em>Sample Listing</em> are
            demonstration entries; you can also log your own external applications in the Tracker tab.
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("discover")}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
              tab === "discover"
                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            Discover &amp; Match ({listings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("tracker")}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
              tab === "tracker"
                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            Application Tracker ({applications.length})
          </button>
        </div>

        {error && <ErrorBanner message={error} />}
        {feedback && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {feedback}
          </div>
        )}
        {loading && <LoadingState label="Matching opportunities with your student profile..." />}

        {!loading && tab === "discover" && (
          <div className="space-y-5">
            {/* Search & Filters */}
            <Card>
              <CardContent className="pt-5 grid gap-3 sm:grid-cols-4">
                <div className="sm:col-span-2 relative">
                  <Search
                    className="h-4 w-4 text-slate-400 absolute left-3 top-3"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Search jobs by title, company, location, or skill"
                    placeholder="Search title, company, location, or skill..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <select
                  aria-label="Filter by role type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="all">All Types</option>
                  <option value="internship">Internships</option>
                  <option value="job">Full-Time Jobs</option>
                </select>
                <select
                  aria-label="Filter by work mode"
                  value={workModeFilter}
                  onChange={(e) => setWorkModeFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="all">All Work Modes</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                </select>
              </CardContent>
            </Card>

            {/* Listings */}
            {listings.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="h-5 w-5" />}
                title="No matching roles found"
                description="Try clearing your search or switching filters."
              />
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                {listings.map((job) => (
                  <Card key={job.id}>
                    <CardHeader>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="indigo">{job.opportunity_type}</Badge>
                          <Badge tone="neutral">{job.work_mode}</Badge>
                          <Badge tone={job.is_demo ? "demo" : "emerald"}>
                            {job.is_demo ? "Sample Listing" : "Verified External"}
                          </Badge>
                        </div>
                        {job.application_status && (
                          <Badge tone="emerald">Tracked: {job.application_status}</Badge>
                        )}
                      </div>
                      <CardTitle className="mt-2">{job.title}</CardTitle>
                      <CardDescription>
                        {job.organization} • {job.location} • {job.experience_level}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3.5">
                      <ProgressBar value={job.match_score} label="Profile Skill Match" />
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {job.match_explanation}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {job.matched_skills.map((s) => (
                          <Badge key={s} tone="emerald">
                            ✓ {s}
                          </Badge>
                        ))}
                        {job.missing_skills.map((s) => (
                          <Badge key={s} tone="amber">
                            Missing: {s}
                          </Badge>
                        ))}
                      </div>

                      {job.suggested_resources.length > 0 && (
                        <p className="text-xs text-slate-500">
                          <strong>Suggested Learning:</strong> {job.suggested_resources.join(" • ")}
                        </p>
                      )}

                      {job.responsibilities && (
                        <p className="text-xs text-slate-600">
                          <strong>Responsibilities:</strong> {job.responsibilities}
                        </p>
                      )}
                      {job.eligibility_summary && (
                        <p className="text-xs text-slate-500">
                          <strong>Eligibility:</strong> {job.eligibility_summary}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleTrackOpportunity(job, "saved")}
                        >
                          Bookmark
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleTrackOpportunity(job, "applied")}
                        >
                          Mark Applied
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={prepLoadingId === job.id}
                          onClick={() => handleInterviewPrep(job.id)}
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          Interview Prep
                        </Button>
                        {job.source_url && (
                          <a
                            href={job.source_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 ml-auto"
                          >
                            External Link <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Interview Prep Panel */}
            {prepData && (
              <Card className="border-indigo-200">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle>Interview Preparation: {prepData.role_title}</CardTitle>
                      <CardDescription>{prepData.organization}</CardDescription>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => setPrepData(null)}>
                      Close
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {prepData.questions.map((q, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
                      <Badge tone="indigo">{q.category}</Badge>
                      <p className="text-sm font-semibold text-slate-900">{q.question}</p>
                      <p className="text-xs text-slate-600">
                        <strong>Suggested Structure:</strong> {q.answer_structure}
                      </p>
                    </div>
                  ))}
                  <p className="text-xs text-slate-500">{prepData.note}</p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {!loading && tab === "tracker" && (
          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Record External Application</CardTitle>
                <CardDescription>Log applications submitted outside CareerOS</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleManualSubmit} className="space-y-3.5">
                  <Input
                    label="Company / Organization"
                    placeholder="e.g., Google"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    required
                  />
                  <Input
                    label="Role title"
                    placeholder="e.g., STEP Intern"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    required
                  />
                  <Input
                    label="Location"
                    placeholder="e.g., Bengaluru / Remote"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                  <Input
                    label="External job link (optional)"
                    placeholder="https://..."
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                  />
                  <div className="space-y-1.5">
                    <label htmlFor="manual-status" className="block text-sm font-medium text-slate-700">
                      Status
                    </label>
                    <select
                      id="manual-status"
                      value={appStatus}
                      onChange={(e) => setAppStatus(e.target.value as ApplicationStatus)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Applied date"
                      type="date"
                      value={appliedAt}
                      onChange={(e) => setAppliedAt(e.target.value)}
                    />
                    <Input
                      label="Follow-up date"
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="app-notes" className="block text-sm font-medium text-slate-700">
                      Notes
                    </label>
                    <textarea
                      id="app-notes"
                      rows={2}
                      placeholder="Referral, assessment deadline, or prep notes..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm"
                    />
                  </div>
                  <Button type="submit" className="w-full" loading={submittingApp}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Application
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle>Your Application History</CardTitle>
                <CardDescription>Persisted in your CareerOS account</CardDescription>
              </CardHeader>
              <CardContent>
                {applications.length === 0 ? (
                  <EmptyState
                    icon={<Briefcase className="h-5 w-5" />}
                    title="No applications tracked yet"
                    description="Bookmark or apply to a listing, or add a manual application on the left."
                  />
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {applications.map((app) => (
                      <div
                        key={app.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900">{app.role_title}</p>
                            {app.is_demo && <Badge tone="demo">Sample</Badge>}
                          </div>
                          <p className="text-xs text-slate-500">
                            {app.company} • {app.location}
                            {app.applied_at && ` • Applied ${app.applied_at}`}
                            {app.follow_up_date && ` • Follow-up ${app.follow_up_date}`}
                          </p>
                          {app.notes && <p className="text-xs text-slate-600">{app.notes}</p>}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            aria-label={`Status for ${app.role_title}`}
                            value={app.status}
                            onChange={(e) =>
                              handleUpdateAppStatus(app.id, e.target.value as ApplicationStatus)
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleDeleteApp(app.id)}
                            aria-label={`Delete ${app.role_title}`}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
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
