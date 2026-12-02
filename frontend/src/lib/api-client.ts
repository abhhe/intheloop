import type {
  ActivityItem,
  AgentChatMessage,
  AgentChatResponse,
  AgentContextOverview,
  ApplicationStatus,
  AuthResponse,
  CareerGoalItem,
  DashboardSummary,
  DiscoverAnalysis,
  FullProfile,
  GitHubRepoInfo,
  InterviewPrepData,
  JobApplicationItem,
  JobListing,
  LearningProgressItem,
  LearningResource,
  LinkedInGuidance,
  OnboardingPayload,
  OpportunityItem,
  ProfileUpdatePayload,
  ProjectItem,
  ProjectRecommendation,
  ResumeAnalysisResult,
  ResumeItem,
  RoadmapData,
  RoadmapMilestone,
  User,
} from "@/types/careeros";
import { handleDemoRequest, isDemoModeEnabled } from "@/lib/demo-fallback";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TOKEN_STORAGE_KEY = "careeros_access_token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (isDemoModeEnabled()) {
    return handleDemoRequest<T>(
      path,
      options.method || "GET",
      typeof options.body === "string" ? options.body : undefined
    );
  }

  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      "Unable to reach the CareerOS backend server. Please ensure the API is running.",
      0
    );
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (typeof errBody?.detail === "string") {
        message = errBody.detail;
      } else if (Array.isArray(errBody?.detail) && errBody.detail[0]?.msg) {
        message = errBody.detail[0].msg;
      }
    } catch {
      // ignore JSON parse errors
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const authApi = {
  register(payload: { full_name: string; email: string; password: string }) {
    return apiRequest<AuthResponse>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return apiRequest<AuthResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  logout() {
    return apiRequest<{ message: string }>("/api/v1/auth/logout", {
      method: "POST",
    });
  },
  me() {
    return apiRequest<User>("/api/v1/auth/me");
  },
  forgotPassword(email: string) {
    return apiRequest<{ message: string; dev_reset_token?: string | null }>(
      "/api/v1/auth/forgot-password",
      {
        method: "POST",
        body: JSON.stringify({ email }),
      }
    );
  },
  resetPassword(payload: { token: string; new_password: string }) {
    return apiRequest<{ message: string }>("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export const profileApi = {
  completeOnboarding(payload: OnboardingPayload) {
    return apiRequest<FullProfile>("/api/v1/profile/onboarding", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  getMyProfile() {
    return apiRequest<FullProfile>("/api/v1/profile/me");
  },
  updateMyProfile(payload: ProfileUpdatePayload) {
    return apiRequest<FullProfile>("/api/v1/profile/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  setActiveGoal(payload: CareerGoalItem) {
    return apiRequest<CareerGoalItem>("/api/v1/profile/goals", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export const dashboardApi = {
  getSummary() {
    return apiRequest<DashboardSummary>("/api/v1/dashboard/summary");
  },
  getActivity() {
    return apiRequest<ActivityItem[]>("/api/v1/dashboard/activity");
  },
};

export const discoverApi = {
  getAnalysis() {
    return apiRequest<DiscoverAnalysis>("/api/v1/discover/analysis");
  },
};

export const roadmapApi = {
  list() {
    return apiRequest<RoadmapData[]>("/api/v1/roadmap");
  },
  create(payload: { title: string; target_role: string; seed_from_skill_gaps?: boolean }) {
    return apiRequest<RoadmapData>("/api/v1/roadmap", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  addMilestone(
    roadmapId: number,
    payload: { title: string; description?: string; phase_type: "weekly" | "monthly" }
  ) {
    return apiRequest<RoadmapMilestone>(`/api/v1/roadmap/${roadmapId}/milestones`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateMilestone(
    milestoneId: number,
    payload: { status?: "pending" | "in_progress" | "completed"; title?: string }
  ) {
    return apiRequest<RoadmapMilestone>(`/api/v1/roadmap/milestones/${milestoneId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  deleteMilestone(milestoneId: number) {
    return apiRequest<void>(`/api/v1/roadmap/milestones/${milestoneId}`, {
      method: "DELETE",
    });
  },
};

export const learnApi = {
  listResources(track?: string) {
    const query = track && track !== "All" ? `?track=${encodeURIComponent(track)}` : "";
    return apiRequest<LearningResource[]>(`/api/v1/learn/resources${query}`);
  },
  listProgress() {
    return apiRequest<LearningProgressItem[]>("/api/v1/learn/progress");
  },
  createProgress(payload: {
    resource_id?: number | null;
    topic: string;
    track: string;
    status: "not_started" | "in_progress" | "completed";
    progress_pct: number;
  }) {
    return apiRequest<LearningProgressItem>("/api/v1/learn/progress", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateProgress(
    progressId: number,
    payload: { status?: "not_started" | "in_progress" | "completed"; progress_pct?: number }
  ) {
    return apiRequest<LearningProgressItem>(`/api/v1/learn/progress/${progressId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  deleteProgress(progressId: number) {
    return apiRequest<void>(`/api/v1/learn/progress/${progressId}`, {
      method: "DELETE",
    });
  },
};

export const opportunitiesApi = {
  list(opportunityType?: string, q?: string) {
    const search = new URLSearchParams();
    if (opportunityType && opportunityType !== "all") {
      search.set("opportunity_type", opportunityType);
    }
    if (q && q.trim()) {
      search.set("q", q.trim());
    }
    const qs = search.toString();
    return apiRequest<OpportunityItem[]>(`/api/v1/opportunities${qs ? `?${qs}` : ""}`);
  },
  updateStatus(
    opportunityId: number,
    payload: { status: "saved" | "applied" | "interview" | "offer" | "rejected"; notes?: string }
  ) {
    return apiRequest<{ id: number; opportunity_id: number; status: string }>(
      `/api/v1/opportunities/${opportunityId}/status`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
  },
  removeStatus(opportunityId: number) {
    return apiRequest<void>(`/api/v1/opportunities/${opportunityId}/status`, {
      method: "DELETE",
    });
  },
};


export const projectsApi = {
  recommendations() {
    return apiRequest<ProjectRecommendation[]>("/api/v1/projects/recommendations");
  },
  list(publicOnly = false) {
    return apiRequest<ProjectItem[]>(`/api/v1/projects?public_only=${publicOnly}`);
  },
  create(payload: {
    title: string;
    description?: string;
    difficulty: "Beginner" | "Intermediate" | "Advanced";
    technologies: string[];
    github_url?: string;
    live_url?: string;
    status: "planned" | "in_progress" | "completed";
    start_date?: string;
    completion_date?: string;
    is_public: boolean;
  }) {
    return apiRequest<ProjectItem>("/api/v1/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(
    projectId: number,
    payload: Partial<{
      title: string;
      description: string;
      difficulty: "Beginner" | "Intermediate" | "Advanced";
      technologies: string[];
      github_url: string;
      live_url: string;
      status: "planned" | "in_progress" | "completed";
      start_date: string;
      completion_date: string;
      is_public: boolean;
    }>
  ) {
    return apiRequest<ProjectItem>(`/api/v1/projects/${projectId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  delete(projectId: number) {
    return apiRequest<void>(`/api/v1/projects/${projectId}`, {
      method: "DELETE",
    });
  },
  fetchGitHubRepo(url: string) {
    return apiRequest<GitHubRepoInfo>(
      `/api/v1/projects/github-repo?url=${encodeURIComponent(url)}`
    );
  },
};

export const identityApi = {
  listResumes() {
    return apiRequest<ResumeItem[]>("/api/v1/identity/resumes");
  },
  async uploadResume(file: File, title: string): Promise<ResumeItem> {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title);

    const response = await fetch(`${API_BASE_URL}/api/v1/identity/resumes/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) {
      let message = `Upload failed (${response.status})`;
      try {
        const err = await response.json();
        if (typeof err?.detail === "string") message = err.detail;
      } catch {
        // ignore
      }
      throw new ApiError(message, response.status);
    }
    return (await response.json()) as ResumeItem;
  },
  async downloadResume(resumeId: number, filename: string): Promise<void> {
    const token = getStoredToken();
    const response = await fetch(`${API_BASE_URL}/api/v1/identity/resumes/${resumeId}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new ApiError("Failed to download resume.", response.status);
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename || "resume.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  deleteResume(resumeId: number) {
    return apiRequest<void>(`/api/v1/identity/resumes/${resumeId}`, {
      method: "DELETE",
    });
  },
  analyzeResume(resumeId: number) {
    return apiRequest<ResumeAnalysisResult>(`/api/v1/identity/resumes/${resumeId}/analyze`, {
      method: "POST",
    });
  },
  getLinkedIn() {
    return apiRequest<LinkedInGuidance>("/api/v1/identity/linkedin");
  },
  updateLinkedIn(payload: { linkedin_url: string; headline?: string }) {
    return apiRequest<LinkedInGuidance>("/api/v1/identity/linkedin", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
};


export const jobsApi = {
  list(params?: {
    q?: string;
    opportunity_type?: string;
    work_mode?: string;
    location?: string;
    experience_level?: string;
  }) {
    const search = new URLSearchParams();
    if (params?.q) search.set("q", params.q);
    if (params?.opportunity_type && params.opportunity_type !== "all") {
      search.set("opportunity_type", params.opportunity_type);
    }
    if (params?.work_mode && params.work_mode !== "all") {
      search.set("work_mode", params.work_mode);
    }
    if (params?.location) search.set("location", params.location);
    if (params?.experience_level && params.experience_level !== "all") {
      search.set("experience_level", params.experience_level);
    }
    const qs = search.toString();
    return apiRequest<JobListing[]>(`/api/v1/jobs${qs ? `?${qs}` : ""}`);
  },
  listApplications() {
    return apiRequest<JobApplicationItem[]>("/api/v1/jobs/applications");
  },
  createApplication(payload: {
    opportunity_id?: number;
    custom_company?: string;
    custom_role?: string;
    custom_location?: string;
    external_url?: string;
    status: ApplicationStatus;
    applied_at?: string;
    follow_up_date?: string;
    notes?: string;
  }) {
    return apiRequest<JobApplicationItem>("/api/v1/jobs/applications", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateApplication(
    appId: number,
    payload: Partial<{
      status: ApplicationStatus;
      applied_at: string;
      follow_up_date: string;
      notes: string;
    }>
  ) {
    return apiRequest<JobApplicationItem>(`/api/v1/jobs/applications/${appId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  deleteApplication(appId: number) {
    return apiRequest<void>(`/api/v1/jobs/applications/${appId}`, {
      method: "DELETE",
    });
  },
  interviewPrep(opportunityId: number) {
    return apiRequest<InterviewPrepData>(`/api/v1/jobs/${opportunityId}/interview-prep`, {
      method: "POST",
    });
  },
};


export const agentApi = {
  getOverview() {
    return apiRequest<AgentContextOverview>("/api/v1/agent/overview");
  },
  getHistory() {
    return apiRequest<AgentChatMessage[]>("/api/v1/agent/history");
  },
  chat(message: string) {
    return apiRequest<AgentChatResponse>("/api/v1/agent/chat", {
      method: "POST",
      body: JSON.stringify({ message }),
    });
  },
  clearHistory() {
    return apiRequest<void>("/api/v1/agent/history", {
      method: "DELETE",
    });
  },
};
