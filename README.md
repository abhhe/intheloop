# CareerOS – AI-Powered Career Operating System

> **Your Career. Your Roadmap. Your AI Career Agent.**

Built for the **Google for Developers – Build with AI Hackathon** (Vertical: **Education & Student Career Readiness**).

---

## 1. Problem Statement & Chosen Vertical

College students face fragmented career preparation—juggling scattered roadmaps, generic resume templates, unverified job boards, and stateless chatbots that forget their academic year, branch, skills, and goals.

**CareerOS** transforms career confusion into career clarity by unifying the entire student career journey inside one stateful, AI-powered operating system.

---

## 2. Our Approach & Solution

Instead of building a standalone chatbot or job portal, CareerOS centers every feature around a persistent **Student Career Graph** in a relational database:
- Every module reads from and writes back to the student's verified profile.
- The **AI Career Agent** reads the complete student context across all modules, computes a personalized **Next Best Action**, and links recommendations directly to actionable pages.
- All recommendations are **explainable and honest**: CareerOS never fabricates achievements, certifications, or real-world job vacancies.

---

## 3. Eight Interconnected Modules

1. **Discover (`/dashboard/discover`):** Evaluates student skills and career interests against role competency matrices to identify best-fit roles and exact skill gaps.
2. **Roadmap (`/dashboard/roadmap`):** Generates starter weekly/monthly milestones from skill gaps and tracks custom milestone completion.
3. **Learn & Upskill (`/dashboard/learn`):** Serves curated learning resources and persists personal DSA/technical topic progress.
4. **Build & Showcase (`/dashboard/build`):** Recommends profile-matched projects, manages project status (`planned`, `in_progress`, `completed`), verifies public GitHub repositories via the GitHub REST API, and powers a public Portfolio Showcase.
5. **Opportunities (`/dashboard/opportunities`):** Lists hackathons and student opportunities (clearly labeling sample catalog items) with persistent bookmarking and status tracking.
6. **Professional Identity (`/dashboard/identity`):** Supports secure `.pdf`/`.txt`/`.md` resume upload, download, section & role-skill analysis, bullet clarity tips, and validated LinkedIn profile guidance.
7. **Internships & Jobs (`/dashboard/jobs`):** Provides role search/filters, personalized skill-match scores, manual & catalog application tracking (`saved`, `applied`, `assessment`, `interview`, `offer`, `rejected`), and grounded interview preparation.
8. **AI Career Agent (`/dashboard/agent`):** Stateful career strategist powered by Google Gemini (`google-genai`) with a deterministic profile fallback, persistent conversation history, and cross-module action links.

---

## 4. System Architecture & Technology Stack

- **Frontend (`frontend/`):** Next.js (App Router, TypeScript), Tailwind CSS, Lucide Icons
- **Backend (`backend/`):** FastAPI (Python), SQLAlchemy ORM, Pydantic v2, `bcrypt` + `PyJWT`, `pypdf`, `httpx`
- **Database:** SQLite for zero-setup local development (with PostgreSQL/Supabase compatibility via `DATABASE_URL`)
- **AI Integration:** Google Gemini API (`google-genai` SDK, `gemini-3.5-flash-lite` structured JSON output) + deterministic rule-based fallback
- **Testing & Quality:** `pytest` + `httpx` (Backend API & E2E tests), ESLint + TypeScript + `next build` (Frontend)

---

## 5. AI Implementation & Grounding Logic

1. **Context Builder (`backend/app/ai/context_builder.py`):** Compiles a read-only snapshot of the authenticated student's education, skills, skill gaps, roadmap progress, learning topics, projects, resume analysis, and job applications.
2. **Next Best Action Engine (`backend/app/ai/engine.py`):** Deterministically prioritizes the single highest-impact next step (e.g., onboarding → roadmap → top skill gap → pending milestone → starter project → resume → interview prep).
3. **Gemini + Fallback:** When `GEMINI_API_KEY` is set, Gemini returns structured JSON (`reply` + allowlisted `action_modules`) grounded strictly in the student's DB snapshot. If the key is missing, rate-limited, or unreachable, CareerOS automatically falls back to a profile-grounded deterministic engine and labels the mode transparently.

---

## 6. Database Design

Core relational tables in `backend/app/models/entities.py`:
- `users`, `password_reset_tokens`, `student_profiles`, `education_details`
- `skills`, `student_skills`, `career_interests`, `career_goals`
- `roadmaps`, `roadmap_milestones`
- `learning_resources`, `learning_progress`
- `projects`, `project_skills`
- `opportunities`, `opportunity_applications`
- `resumes`, `resume_analyses`
- `ai_conversation_history`, `student_activity`

---

## 7. Setup & Execution Instructions

### Backend
```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate  |  macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # Add GEMINI_API_KEY if available
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```
Open `http://localhost:3000`.

### Automated Tests
```bash
# Backend (14 tests covering auth, all 8 modules, isolation, and 10-step E2E journey)
cd backend && .\venv\Scripts\pytest -v

# Frontend (ESLint + TypeScript + Production Build)
cd frontend && npm run lint && npm run build
```

---

## 8. Assumptions & Limitations

- **Sample Catalog Data:** Seeded `LearningResource` and `Opportunity` listings (`is_demo=True`) are clearly labeled as sample catalog entries because paid external job-board APIs are not assumed. Students can log real external applications manually in **Internships & Jobs**.
- **AI Provider Fallback:** Without a `GEMINI_API_KEY` in `backend/.env`, the AI Career Agent runs in transparent `deterministic_fallback` mode.
- **GitHub API:** Public repository verification uses unauthenticated `api.github.com` requests (60 req/hr limit) and degrades gracefully if offline.
