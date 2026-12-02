import type {
  AgentChatMessage,
  AgentChatResponse,
  AgentContextOverview,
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
  OpportunityItem,
  ProjectItem,
  ProjectRecommendation,
  ResumeAnalysisResult,
  ResumeItem,
  RoadmapData,
  User,
} from "@/types/careeros";

const DEMO_MODE_KEY = "careeros_offline_demo_mode";

export function isDemoModeEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(DEMO_MODE_KEY) === "true";
}

export function setDemoModeEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  if (enabled) {
    window.localStorage.setItem(DEMO_MODE_KEY, "true");
  } else {
    window.localStorage.removeItem(DEMO_MODE_KEY);
  }
}

export const DEMO_USER: User = {
  id: 999,
  email: "demo.student@careeros.edu",
  full_name: "Rohan Kulkarni",
  onboarding_completed: true,
  created_at: "2026-10-01T10:00:00Z",
};

export const DEMO_PROFILE: FullProfile = {
  id: 999,
  email: "demo.student@careeros.edu",
  full_name: "Rohan Kulkarni",
  onboarding_completed: true,
  profile: {
    headline: "2nd Year CSE • Python, C & Aspiring AI/ML Engineer",
    bio: "Undergraduate Computer Science student building strong DSA and applied Machine Learning foundations.",
    github_username: "rohan-demo-dev",
    linkedin_url: "https://linkedin.com/in/rohan-kulkarni-demo",
    portfolio_url: "https://rohan-demo.vercel.app",
    preferred_roles: ["AI/ML Engineer", "Software Engineer"],
    readiness_score: 85,
  },
  education: [
    {
      id: 1,
      college_name: "Demo Institute of Technology",
      degree: "B.Tech",
      branch: "Computer Science & Engineering",
      academic_year: 2,
      graduation_year: 2028,
      is_primary: true,
    },
  ],
  skills: [
    { id: 1, name: "Python", category: "Language", proficiency: "Intermediate", proficiency_level: 3 },
    { id: 2, name: "C", category: "Language", proficiency: "Intermediate", proficiency_level: 3 },
    { id: 3, name: "DSA", category: "Core CS", proficiency: "Beginner", proficiency_level: 2 },
    { id: 4, name: "Git", category: "Tools", proficiency: "Intermediate", proficiency_level: 3 },
  ],
  career_interests: ["AI / Machine Learning", "Backend & Cloud Systems"],
  career_goals: [
    {
      id: 1,
      target_role: "AI/ML Engineer",
      learning_goal: "Master NumPy & Pandas, complete Trees/Graphs in DSA, and ship 2 ML projects.",
      timeline_months: 6,
      status: "active",
    },
  ],
};

let demoRoadmaps: RoadmapData[] = [
  {
    id: 1,
    title: "AI/ML Engineer Preparation Roadmap",
    target_role: "AI/ML Engineer",
    status: "active",
    completed_count: 1,
    total_count: 3,
    progress_pct: 33,
    milestones: [
      {
        id: 101,
        roadmap_id: 1,
        title: "Complete DSA Linked Lists & Stacks practice",
        description: "Offline demo milestone",
        phase_type: "weekly",
        status: "completed",
        order_index: 0,
        due_date: null,
        created_at: "2026-10-01T10:00:00Z",
      },
      {
        id: 102,
        roadmap_id: 1,
        title: "Learn NumPy arrays & Pandas DataFrames",
        description: "Offline demo milestone",
        phase_type: "weekly",
        status: "in_progress",
        order_index: 1,
        due_date: null,
        created_at: "2026-10-05T10:00:00Z",
      },
      {
        id: 103,
        roadmap_id: 1,
        title: "Build a Scikit-learn classification project",
        description: "Offline demo milestone",
        phase_type: "monthly",
        status: "pending",
        order_index: 2,
        due_date: null,
        created_at: "2026-10-10T10:00:00Z",
      },
    ],
  },
];

const DEMO_RESOURCES: LearningResource[] = [
  {
    id: 1,
    title: "Python for Data Science & AI Foundations",
    track: "AI/ML",
    difficulty: "Beginner",
    resource_type: "Course",
    url: "https://developers.google.com/machine-learning/crash-course",
    is_demo: true,
  },
  {
    id: 2,
    title: "Data Structures & Algorithms: Trees, Graphs & DP",
    track: "DSA",
    difficulty: "Intermediate",
    resource_type: "Practice Track",
    url: "https://neetcode.io/",
    is_demo: true,
  },
  {
    id: 3,
    title: "Full-Stack Web Engineering with TypeScript & Next.js",
    track: "Web Development",
    difficulty: "Intermediate",
    resource_type: "Documentation",
    url: "https://nextjs.org/docs",
    is_demo: true,
  },
];

let demoLearningProgress: LearningProgressItem[] = [
  {
    id: 1,
    resource_id: 2,
    topic: "DSA: Linked Lists (Completed)",
    track: "DSA",
    status: "completed",
    progress_pct: 100,
    updated_at: "2026-10-15T10:00:00Z",
  },
];

let demoProjects: ProjectItem[] = [
  {
    id: 1,
    title: "Student Expense & Budget Analyzer (Demo)",
    description: "CLI tool in Python analyzing monthly CSV expenses with summary statistics.",
    difficulty: "Beginner",
    technologies: ["Python", "Pandas"],
    github_url: "https://github.com/rohan-demo-dev/expense-analyzer",
    live_url: null,
    status: "completed",
    start_date: "2026-10-05",
    completion_date: "2026-11-01",
    is_public: true,
    created_at: "2026-10-05T10:00:00Z",
    updated_at: "2026-11-01T10:00:00Z",
  },
];

let demoOpportunities: OpportunityItem[] = [
  {
    id: 1,
    title: "Build with AI Student Hackathon (Sample)",
    organization: "Google Developer Groups",
    opportunity_type: "hackathon",
    location: "Hybrid / Online",
    eligibility_summary: "Open to undergraduate engineering students across all years.",
    source_url: "https://developers.google.com/community/gdg",
    deadline: null,
    is_demo: true,
    application_status: "saved",
    application_notes: null,
  },
  {
    id: 2,
    title: "AI/ML Research & Engineering Intern (Sample)",
    organization: "Demo AI Studio",
    opportunity_type: "internship",
    location: "Remote",
    eligibility_summary: "Students with Python data fundamentals and 1+ ML project.",
    source_url: null,
    deadline: null,
    is_demo: true,
    application_status: null,
    application_notes: null,
  },
];

const demoResumes: ResumeItem[] = [
  {
    id: 1,
    title: "Rohan_Kulkarni_Demo_Resume",
    file_name: "rohan_resume_demo.pdf",
    content_type: "application/pdf",
    file_size: 48200,
    is_primary: true,
    created_at: "2026-11-01T10:00:00Z",
    latest_analysis: {
      detected_sections: { education: true, skills: true, projects: true, experience: false },
      matched_role_skills: ["Python", "DSA"],
      missing_role_skills: ["NumPy", "Pandas", "Linear Algebra", "Scikit-learn"],
      missing_information: ["No clear 'Experience' section detected (consider adding hackathons or coursework)."],
      improvement_suggestions: [
        "Highlight NumPy, Pandas, and Scikit-learn once you complete your roadmap milestones.",
      ],
      bullet_rewrites: [
        "Start project bullets with strong action verbs: 'Built', 'Engineered', or 'Evaluated'.",
      ],
      target_role: "AI/ML Engineer",
      analysis_mode: "offline_demo_preview",
    },
  },
];

const demoJobs: JobListing[] = [
  {
    id: 2,
    title: "AI/ML Research & Engineering Intern (Sample)",
    organization: "Demo AI Studio",
    opportunity_type: "internship",
    location: "Remote",
    work_mode: "Remote",
    experience_level: "2nd–4th Year Student",
    required_skills: ["Python", "NumPy", "Pandas", "Scikit-learn"],
    responsibilities: "Clean datasets, train baseline ML models, and evaluate prediction metrics.",
    eligibility_summary: "Students with Python data fundamentals and 1+ ML project.",
    source_url: null,
    deadline: null,
    is_demo: true,
    match_score: 25,
    matched_skills: ["Python"],
    missing_skills: ["NumPy", "Pandas", "Scikit-learn"],
    match_explanation: "Matches 1 of 4 required skills (Python). Missing: NumPy, Pandas, Scikit-learn.",
    suggested_resources: ["Python for Data Science & AI Foundations"],
    application_id: null,
    application_status: null,
  },
  {
    id: 3,
    title: "Summer Software Engineering Intern (Sample)",
    organization: "Demo Cloud Labs",
    opportunity_type: "internship",
    location: "Bengaluru",
    work_mode: "Hybrid",
    experience_level: "2nd & 3rd Year Student",
    required_skills: ["Python", "DSA", "SQL", "Git"],
    responsibilities: "Build backend REST endpoints, write unit tests, and collaborate in agile sprints.",
    eligibility_summary: "2nd & 3rd year CS/IT students with Python or TypeScript projects.",
    source_url: null,
    deadline: null,
    is_demo: true,
    match_score: 75,
    matched_skills: ["Python", "DSA", "Git"],
    missing_skills: ["SQL"],
    match_explanation: "Matches 3 of 4 required skills (Python, DSA, Git). Missing: SQL.",
    suggested_resources: [],
    application_id: 10,
    application_status: "saved",
  },
];

let demoApplications: JobApplicationItem[] = [
  {
    id: 10,
    opportunity_id: 3,
    company: "Demo Cloud Labs",
    role_title: "Summer Software Engineering Intern (Sample)",
    location: "Bengaluru",
    external_url: null,
    status: "saved",
    applied_at: null,
    follow_up_date: "2026-12-15",
    notes: "Review SQL basics before applying.",
    is_demo: true,
    updated_at: "2026-11-20T10:00:00Z",
  },
];

let demoChatHistory: AgentChatMessage[] = [
  {
    id: 1,
    role: "assistant",
    message:
      "Offline Demo Mode: Welcome, Rohan! Your 2nd-year CSE profile is loaded locally. Ask me what to learn next, which projects to build, or how to prepare for internships.",
    recommended_actions: [
      { label: "Open Learn & Upskill", module_name: "Learn & Upskill", href: "/dashboard/learn" },
      { label: "Open Roadmap", module_name: "Roadmap", href: "/dashboard/roadmap" },
    ],
    source_mode: "offline_demo_fallback",
    created_at: "2026-12-01T10:00:00Z",
  },
];

export function handleDemoRequest<T>(path: string, method = "GET", bodyStr?: string): T {
  const body = bodyStr ? JSON.parse(bodyStr) : undefined;
  const [cleanPath, queryStr] = path.split("?");
  const params = new URLSearchParams(queryStr || "");

  if (cleanPath === "/api/v1/auth/me") return DEMO_USER as T;
  if (cleanPath === "/api/v1/profile/me") return DEMO_PROFILE as T;
  if (cleanPath === "/api/v1/dashboard/summary") {
    const rm = demoRoadmaps[0];
    const summary: DashboardSummary = {
      profile: DEMO_PROFILE,
      stats: {
        readiness_score: DEMO_PROFILE.profile.readiness_score,
        skills_count: DEMO_PROFILE.skills.length,
        roadmap_completed: rm ? rm.completed_count : 0,
        roadmap_total: rm ? rm.total_count : 0,
        projects_count: demoProjects.length,
        saved_opportunities_count: demoApplications.length,
      },
      recent_activity: [
        {
          id: 1,
          module_name: "Offline Demo",
          action: "Running in Offline Demo Mode (backend unreachable or demo selected)",
          details: "2nd Year CSE • AI/ML Engineer Track",
          created_at: new Date().toISOString(),
        },
      ],
    };
    return summary as T;
  }

  if (cleanPath === "/api/v1/discover/analysis") {
    const out: DiscoverAnalysis = {
      student_skills: DEMO_PROFILE.skills.map((s) => s.name),
      career_interests: DEMO_PROFILE.career_interests,
      active_target_role: "AI/ML Engineer",
      roles: [
        {
          role: "AI/ML Engineer",
          category: "AI / Machine Learning",
          required_skills: ["Python", "NumPy", "Pandas", "Linear Algebra", "Scikit-learn", "DSA"],
          matched_skills: ["Python", "DSA"],
          missing_skills: ["NumPy", "Pandas", "Linear Algebra", "Scikit-learn"],
          match_pct: 33,
          interest_aligned: true,
        },
        {
          role: "Software Engineer",
          category: "Software Engineering",
          required_skills: ["Python", "C", "DSA", "SQL", "Git", "System Design"],
          matched_skills: ["Python", "C", "DSA", "Git"],
          missing_skills: ["SQL", "System Design"],
          match_pct: 67,
          interest_aligned: false,
        },
      ],
      note: "Offline Demo Mode: Computed from demo student skills and interests.",
    };
    return out as T;
  }

  if (cleanPath === "/api/v1/roadmap" && method === "GET") return demoRoadmaps as T;
  if (cleanPath.startsWith("/api/v1/roadmap/milestones/") && method === "PATCH") {
    const id = Number(cleanPath.split("/").pop());
    demoRoadmaps = demoRoadmaps.map((rm) => {
      const milestones = rm.milestones.map((m) =>
        m.id === id ? { ...m, status: body.status || m.status } : m
      );
      const completed = milestones.filter((m) => m.status === "completed").length;
      return {
        ...rm,
        milestones,
        completed_count: completed,
        progress_pct: Math.round((completed / milestones.length) * 100),
      };
    });
    return demoRoadmaps[0].milestones.find((m) => m.id === id) as T;
  }
  if (cleanPath.endsWith("/milestones") && method === "POST") {
    const nextMs = {
      id: Date.now(),
      roadmap_id: 1,
      title: body.title,
      description: null,
      phase_type: body.phase_type || "weekly",
      status: "pending" as const,
      order_index: demoRoadmaps[0].milestones.length,
      due_date: null,
      created_at: new Date().toISOString(),
    };
    demoRoadmaps[0].milestones.push(nextMs);
    demoRoadmaps[0].total_count = demoRoadmaps[0].milestones.length;
    demoRoadmaps[0].progress_pct = Math.round(
      (demoRoadmaps[0].completed_count / demoRoadmaps[0].total_count) * 100
    );
    return nextMs as T;
  }

  if (cleanPath === "/api/v1/learn/resources") {
    const track = params.get("track");
    return (track && track !== "All"
      ? DEMO_RESOURCES.filter((r) => r.track === track)
      : DEMO_RESOURCES) as T;
  }
  if (cleanPath === "/api/v1/learn/progress" && method === "GET") return demoLearningProgress as T;
  if (cleanPath === "/api/v1/learn/progress" && method === "POST") {
    const item: LearningProgressItem = {
      id: Date.now(),
      resource_id: body.resource_id ?? null,
      topic: body.topic,
      track: body.track,
      status: body.status || "in_progress",
      progress_pct: body.progress_pct ?? 25,
      updated_at: new Date().toISOString(),
    };
    demoLearningProgress = [item, ...demoLearningProgress];
    return item as T;
  }
  if (cleanPath.startsWith("/api/v1/learn/progress/") && method === "PATCH") {
    const id = Number(cleanPath.split("/").pop());
    demoLearningProgress = demoLearningProgress.map((p) =>
      p.id === id
        ? { ...p, status: body.status ?? p.status, progress_pct: body.progress_pct ?? p.progress_pct }
        : p
    );
    return demoLearningProgress.find((p) => p.id === id) as T;
  }

  if (cleanPath === "/api/v1/projects/recommendations") {
    const recs: ProjectRecommendation[] = [
      {
        title: "AI/ML Resume & Skill Matcher",
        description: "Compare job descriptions against student skill lists using TF-IDF / keyword scoring.",
        difficulty: "Intermediate",
        required_skills: ["Python", "Scikit-learn", "FastAPI"],
        expected_outcome: "Interactive web tool demonstrating practical NLP & API engineering.",
        why_suitable: "Builds on your Python skills and aligns with AI/ML Engineer.",
      },
      {
        title: "DSA Algorithm Visualizer & Tracker",
        description: "Interactive step-by-step visualizer for Linked Lists, Trees, and Graph traversals.",
        difficulty: "Intermediate",
        required_skills: ["C", "Python", "DSA"],
        expected_outcome: "Educational showcase proving strong core CS & data structures mastery.",
        why_suitable: "Directly leverages your Python, C, and DSA foundation.",
      },
    ];
    return recs as T;
  }
  if (cleanPath === "/api/v1/projects" && method === "GET") {
    const pub = params.get("public_only") === "true";
    return (pub
      ? demoProjects.filter((p) => p.is_public && p.status === "completed")
      : demoProjects) as T;
  }
  if (cleanPath === "/api/v1/projects" && method === "POST") {
    const proj: ProjectItem = {
      id: Date.now(),
      title: body.title,
      description: body.description || null,
      difficulty: body.difficulty || "Intermediate",
      technologies: body.technologies || [],
      github_url: body.github_url || null,
      live_url: body.live_url || null,
      status: body.status || "planned",
      start_date: body.start_date || null,
      completion_date: body.completion_date || null,
      is_public: body.is_public ?? true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    demoProjects = [proj, ...demoProjects];
    return proj as T;
  }
  if (cleanPath === "/api/v1/projects/github-repo") {
    const info: GitHubRepoInfo = {
      available: false,
      full_name: null,
      description: null,
      stars: null,
      language: null,
      html_url: null,
      message: "Offline Demo Mode: GitHub API lookup is disabled offline, but your link can still be saved.",
    };
    return info as T;
  }

  if (cleanPath === "/api/v1/opportunities" && method === "GET") {
    const type = params.get("opportunity_type");
    const q = (params.get("q") || "").toLowerCase();
    return demoOpportunities.filter((o) => {
      if (type && type !== "all" && o.opportunity_type !== type) return false;
      if (q && !`${o.title} ${o.organization} ${o.location}`.toLowerCase().includes(q)) return false;
      return true;
    }) as T;
  }
  if (cleanPath.startsWith("/api/v1/opportunities/") && method === "PUT") {
    const id = Number(cleanPath.split("/")[4]);
    demoOpportunities = demoOpportunities.map((o) =>
      o.id === id ? { ...o, application_status: body.status } : o
    );
    return { id: 1, opportunity_id: id, status: body.status } as T;
  }

  if (cleanPath === "/api/v1/identity/resumes") return demoResumes as T;
  if (cleanPath.endsWith("/analyze") && method === "POST") {
    return demoResumes[0].latest_analysis as ResumeAnalysisResult as T;
  }
  if (cleanPath === "/api/v1/identity/linkedin") {
    const li: LinkedInGuidance = {
      linkedin_url: DEMO_PROFILE.profile.linkedin_url,
      headline: DEMO_PROFILE.profile.headline,
      suggestions: [
        "Offline Demo Mode: Your LinkedIn essentials look aligned. Keep featuring your completed Python projects.",
      ],
      note: "Offline Demo Mode preview.",
    };
    return li as T;
  }

  if (cleanPath === "/api/v1/jobs" && method === "GET") {
    const q = (params.get("q") || "").toLowerCase();
    const wm = params.get("work_mode");
    return demoJobs.filter((j) => {
      if (wm && wm !== "all" && j.work_mode !== wm) return false;
      if (q && !`${j.title} ${j.organization} ${j.required_skills.join(" ")}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    }) as T;
  }
  if (cleanPath === "/api/v1/jobs/applications" && method === "GET") return demoApplications as T;
  if (cleanPath === "/api/v1/jobs/applications" && method === "POST") {
    const app: JobApplicationItem = {
      id: Date.now(),
      opportunity_id: body.opportunity_id ?? null,
      company: body.custom_company || "Demo Company",
      role_title: body.custom_role || "Demo Role",
      location: body.custom_location || "Remote",
      external_url: body.external_url || null,
      status: body.status || "applied",
      applied_at: body.applied_at || null,
      follow_up_date: body.follow_up_date || null,
      notes: body.notes || null,
      is_demo: true,
      updated_at: new Date().toISOString(),
    };
    demoApplications = [app, ...demoApplications];
    return app as T;
  }
  if (cleanPath.endsWith("/interview-prep") && method === "POST") {
    const prep: InterviewPrepData = {
      role_title: "AI/ML Research & Engineering Intern (Sample)",
      organization: "Demo AI Studio",
      grounded_skills: ["Python", "C", "DSA", "Git"],
      questions: [
        {
          category: "Technical Core",
          question: "How would you apply Python to clean datasets and evaluate a baseline ML model?",
          answer_structure: "State approach → Mention libraries (NumPy/Pandas) → Discuss train/test split.",
        },
        {
          category: "Project Walkthrough",
          question: "Walk me through your Student Expense & Budget Analyzer project.",
          answer_structure: "Goal → Python implementation → Edge cases handled → Next improvement.",
        },
      ],
      note: "Offline Demo Mode: Grounded in demo student profile.",
    };
    return prep as T;
  }

  if (cleanPath === "/api/v1/agent/overview") {
    const ov: AgentContextOverview = {
      student_name: DEMO_USER.full_name,
      readiness_score: DEMO_PROFILE.profile.readiness_score,
      target_role: "AI/ML Engineer",
      skills_count: DEMO_PROFILE.skills.length,
      pending_milestones_count: demoRoadmaps[0].milestones.filter((m) => m.status !== "completed").length,
      projects_count: demoProjects.length,
      resumes_count: demoResumes.length,
      applications_count: demoApplications.length,
      next_best_action: {
        title: "Start learning NumPy to close your top skill gap",
        why_it_matters: "NumPy is required for AI/ML Engineer and is not yet in your completed skills.",
        priority: "High",
        estimated_effort: "45 mins",
        module_name: "Learn & Upskill",
        href: "/dashboard/learn",
        source_mode: "offline_demo_fallback",
      },
      ai_provider_configured: false,
    };
    return ov as T;
  }
  if (cleanPath === "/api/v1/agent/history" && method === "GET") return demoChatHistory as T;
  if (cleanPath === "/api/v1/agent/chat" && method === "POST") {
    const userMsg = String(body?.message || "");
    const reply =
      `Offline Demo Mode (backend unreachable): Based on Rohan's 2nd-year CSE profile (Python, C, DSA), ` +
      `your top priority for AI/ML Engineer is learning NumPy & Pandas, completing your pending roadmap milestones, ` +
      `and preparing for the Summer Software Engineering Intern (75% skill match).`;
    const actions = [
      { label: "Open Learn & Upskill", module_name: "Learn & Upskill", href: "/dashboard/learn" },
      { label: "Open Roadmap", module_name: "Roadmap", href: "/dashboard/roadmap" },
      { label: "Open Internships & Jobs", module_name: "Internships & Jobs", href: "/dashboard/jobs" },
    ];
    demoChatHistory = [
      ...demoChatHistory,
      { id: Date.now(), role: "user", message: userMsg, recommended_actions: [], source_mode: null, created_at: new Date().toISOString() },
      { id: Date.now() + 1, role: "assistant", message: reply, recommended_actions: actions, source_mode: "offline_demo_fallback", created_at: new Date().toISOString() },
    ];
    const resp: AgentChatResponse = {
      reply,
      recommended_actions: actions,
      source_mode: "offline_demo_fallback",
      disclaimer: "Offline Demo Mode active because the backend server is unreachable.",
      next_best_action: {
        title: "Start learning NumPy to close your top skill gap",
        why_it_matters: "NumPy is required for AI/ML Engineer.",
        priority: "High",
        estimated_effort: "45 mins",
        module_name: "Learn & Upskill",
        href: "/dashboard/learn",
        source_mode: "offline_demo_fallback",
      },
    };
    return resp as T;
  }

  return undefined as T;
}
