export interface User {
  id: number;
  email: string;
  full_name: string;
  onboarding_completed: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface SkillItem {
  id?: number;
  name: string;
  category: string;
  proficiency: string;
  proficiency_level: number;
  verified_source?: string;
}

export interface EducationItem {
  id?: number;
  college_name: string;
  degree: string;
  branch: string;
  academic_year: number;
  graduation_year?: number | null;
  cgpa?: string | null;
  is_primary?: boolean;
}

export interface CareerGoalItem {
  id?: number;
  target_role: string;
  learning_goal: string;
  timeline_months: number;
  status?: string;
}

export interface StudentProfileDetails {
  headline: string | null;
  bio: string | null;
  github_username: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  preferred_roles: string[];
  readiness_score: number;
}

export interface FullProfile {
  id: number;
  email: string;
  full_name: string;
  onboarding_completed: boolean;
  profile: StudentProfileDetails;
  education: EducationItem[];
  skills: SkillItem[];
  career_interests: string[];
  career_goals: CareerGoalItem[];
}

export interface DashboardStats {
  readiness_score: number;
  skills_count: number;
  roadmap_completed: number;
  roadmap_total: number;
  projects_count: number;
  saved_opportunities_count: number;
}

export interface ActivityItem {
  id: number;
  module_name: string;
  action: string;
  details: string | null;
  created_at: string;
}

export interface DashboardSummary {
  profile: FullProfile;
  stats: DashboardStats;
  recent_activity: ActivityItem[];
}

export interface OnboardingPayload {
  full_name: string;
  college_name: string;
  degree: string;
  branch: string;
  academic_year: number;
  skills: SkillItem[];
  career_interests: string[];
  preferred_roles: string[];
  learning_goal: string;
  timeline_months: number;
}

export interface ProfileUpdatePayload {
  full_name?: string;
  headline?: string;
  bio?: string;
  github_username?: string;
  linkedin_url?: string;
  portfolio_url?: string;
  preferred_roles?: string[];
  education?: EducationItem;
  skills?: SkillItem[];
  career_interests?: string[];
  career_goal?: CareerGoalItem;
}

// --- Module 1: Discover ---
export interface RoleMatch {
  role: string;
  category: string;
  required_skills: string[];
  matched_skills: string[];
  missing_skills: string[];
  match_pct: number;
  interest_aligned: boolean;
}

export interface DiscoverAnalysis {
  student_skills: string[];
  career_interests: string[];
  active_target_role: string | null;
  roles: RoleMatch[];
  note: string;
}

// --- Module 2: Roadmap ---
export interface RoadmapMilestone {
  id: number;
  roadmap_id: number;
  title: string;
  description: string | null;
  phase_type: "weekly" | "monthly";
  status: "pending" | "in_progress" | "completed";
  order_index: number;
  due_date: string | null;
  created_at: string;
}

export interface RoadmapData {
  id: number;
  title: string;
  target_role: string;
  status: string;
  completed_count: number;
  total_count: number;
  progress_pct: number;
  milestones: RoadmapMilestone[];
}

// --- Module 3: Learn & Upskill ---
export interface LearningResource {
  id: number;
  title: string;
  track: string;
  difficulty: string;
  resource_type: string;
  url: string | null;
  is_demo: boolean;
}

export interface LearningProgressItem {
  id: number;
  resource_id: number | null;
  topic: string;
  track: string;
  status: "not_started" | "in_progress" | "completed";
  progress_pct: number;
  updated_at: string;
}

// --- Module 5: Opportunities ---
export interface OpportunityItem {
  id: number;
  title: string;
  organization: string;
  opportunity_type: string;
  location: string;
  eligibility_summary: string | null;
  source_url: string | null;
  deadline: string | null;
  is_demo: boolean;
  application_status: string | null;
  application_notes: string | null;
}


// --- Task 2: Build & Showcase ---
export interface ProjectRecommendation {
  title: string;
  description: string;
  difficulty: string;
  required_skills: string[];
  expected_outcome: string;
  why_suitable: string;
}

export interface ProjectItem {
  id: number;
  title: string;
  description: string | null;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  technologies: string[];
  github_url: string | null;
  live_url: string | null;
  status: "planned" | "in_progress" | "completed";
  start_date: string | null;
  completion_date: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface GitHubRepoInfo {
  available: boolean;
  full_name: string | null;
  description: string | null;
  stars: number | null;
  language: string | null;
  html_url: string | null;
  message: string;
}

// --- Task 2: Professional Identity ---
export interface ResumeAnalysisResult {
  detected_sections: Record<string, boolean>;
  matched_role_skills: string[];
  missing_role_skills: string[];
  missing_information: string[];
  improvement_suggestions: string[];
  bullet_rewrites: string[];
  target_role: string | null;
  analysis_mode: string;
}

export interface ResumeItem {
  id: number;
  title: string;
  file_name: string | null;
  content_type: string | null;
  file_size: number;
  is_primary: boolean;
  created_at: string;
  latest_analysis: ResumeAnalysisResult | null;
}

export interface LinkedInGuidance {
  linkedin_url: string | null;
  headline: string | null;
  suggestions: string[];
  note: string;
}


// --- Task 3: Internships & Jobs ---
export type ApplicationStatus =
  | "saved"
  | "applied"
  | "assessment"
  | "interview"
  | "offer"
  | "rejected";

export interface JobListing {
  id: number;
  title: string;
  organization: string;
  opportunity_type: string;
  location: string;
  work_mode: string;
  experience_level: string;
  required_skills: string[];
  responsibilities: string | null;
  eligibility_summary: string | null;
  source_url: string | null;
  deadline: string | null;
  is_demo: boolean;
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  match_explanation: string;
  suggested_resources: string[];
  application_id: number | null;
  application_status: ApplicationStatus | null;
}

export interface JobApplicationItem {
  id: number;
  opportunity_id: number | null;
  company: string;
  role_title: string;
  location: string;
  external_url: string | null;
  status: ApplicationStatus;
  applied_at: string | null;
  follow_up_date: string | null;
  notes: string | null;
  is_demo: boolean;
  updated_at: string;
}

export interface InterviewQuestion {
  category: string;
  question: string;
  answer_structure: string;
}

export interface InterviewPrepData {
  role_title: string;
  organization: string;
  grounded_skills: string[];
  questions: InterviewQuestion[];
  note: string;
}


// --- Task 4: AI Career Agent ---
export interface AgentActionLink {
  label: string;
  module_name: string;
  href: string;
}

export interface NextBestAction {
  title: string;
  why_it_matters: string;
  priority: "High" | "Medium" | "Low" | string;
  estimated_effort: string;
  module_name: string;
  href: string;
  source_mode: string;
}

export interface AgentContextOverview {
  student_name: string;
  readiness_score: number;
  target_role: string | null;
  skills_count: number;
  pending_milestones_count: number;
  projects_count: number;
  resumes_count: number;
  applications_count: number;
  next_best_action: NextBestAction;
  ai_provider_configured: boolean;
}

export interface AgentChatMessage {
  id: number;
  role: "user" | "assistant" | string;
  message: string;
  recommended_actions: AgentActionLink[];
  source_mode: string | null;
  created_at: string;
}

export interface AgentChatResponse {
  reply: string;
  recommended_actions: AgentActionLink[];
  source_mode: string;
  disclaimer: string;
  next_best_action: NextBestAction;
}
