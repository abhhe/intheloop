import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  Compass,
  FolderGit2,
  GraduationCap,
  Map,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

const eightModules = [
  {
    title: "1. Discover",
    description:
      "Assess your interests, identify best-fit engineering roles, and uncover exact skill gaps.",
    icon: Compass,
  },
  {
    title: "2. Roadmap",
    description:
      "Follow structured weekly and monthly milestones that adapt as your skills grow.",
    icon: Map,
  },
  {
    title: "3. Learn & Upskill",
    description:
      "Track DSA topics, core CS fundamentals, and curated resources in one organized place.",
    icon: GraduationCap,
  },
  {
    title: "4. Build & Showcase",
    description:
      "Turn ideas into real portfolio projects and connect your GitHub repositories.",
    icon: FolderGit2,
  },
  {
    title: "5. Opportunities",
    description:
      "Discover hackathons, coding competitions, workshops, and student scholarships.",
    icon: Trophy,
  },
  {
    title: "6. Professional Identity",
    description:
      "Craft an ATS-ready resume, optimize your LinkedIn, and align your portfolio.",
    icon: Sparkles,
  },
  {
    title: "7. Internships & Jobs",
    description:
      "Check role eligibility, prepare for interviews, and track every application.",
    icon: Briefcase,
  },
  {
    title: "8. AI Career Agent",
    description:
      "Your stateful mentor that connects all seven modules and suggests your next best action.",
    icon: Bot,
  },
];

const steps = [
  {
    step: "01",
    title: "Build Your Student Career Graph",
    description:
      "Share your degree, branch, current year, technical skills, and career interests in a 2-minute onboarding flow.",
  },
  {
    step: "02",
    title: "Get a Grounded, Realistic Plan",
    description:
      "CareerOS maps your current skills against your target role to highlight gaps, milestones, and starter projects.",
  },
  {
    step: "03",
    title: "Execute, Track, and Adapt",
    description:
      "As you complete DSA topics, ship GitHub projects, or apply to internships, your readiness score and next actions update.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo />
          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#modules" className="hover:text-slate-900 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors">
              How It Works
            </a>
            <a href="#ai-agent" className="hover:text-slate-900 transition-colors">
              AI Career Agent
            </a>
            <a href="#benefits" className="hover:text-slate-900 transition-colors">
              For Students
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-slate-700 hover:text-slate-900 px-3 py-2 rounded-lg transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors shadow-xs"
            >
              Get Started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-slate-50/70 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <Badge tone="indigo" className="mb-5">
                Built for College Students • Google Build with AI
              </Badge>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
                Your Career. Your Roadmap. Your AI Career Agent.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed">
                CareerOS transforms career confusion into clarity. Instead of juggling scattered
                roadmaps, spreadsheets, and generic chatbots, manage your skills, projects,
                opportunities, and job readiness in one intelligent operating system.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <Link
                  href="/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#modules"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Explore Features
                </a>
              </div>
            </div>

            {/* Clean SaaS Preview Card */}
            <div className="mt-14 mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Example Student Journey
                  </span>
                </div>
                <Badge tone="neutral">2nd Year CSE • AI/ML Track</Badge>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                  <p className="text-xs font-medium text-slate-500">Current Profile</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    Python, C, DSA (Linked Lists)
                  </p>
                </div>
                <div className="rounded-xl bg-indigo-50/60 p-4 border border-indigo-100">
                  <p className="text-xs font-medium text-indigo-700">Identified Skill Gaps</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    NumPy, Pandas, Trees & Graphs, Scikit-learn
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50/60 p-4 border border-emerald-100">
                  <p className="text-xs font-medium text-emerald-700">Next Best Action</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    Build a Python Data Explorer &amp; enter a Student Hackathon
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Eight Building Blocks */}
        <section id="modules" className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Eight Interconnected Modules
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Every stage of your student career, unified.
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Each module reads from and updates your central student profile so nothing feels
                disconnected.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {eightModules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <Card key={mod.title} className="hover:border-indigo-200 transition-colors">
                    <CardContent className="pt-6">
                      <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900">{mod.title}</h3>
                      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                        {mod.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-y border-slate-200 bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                How CareerOS Works
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                From onboarding to internship-ready in three steps.
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {steps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <span className="text-xs font-bold tracking-wider text-indigo-600">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* AI Career Agent Showcase */}
        <section id="ai-agent" className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <Badge tone="indigo">AI Career Agent</Badge>
                <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Not a generic chatbot. A stateful career strategist.
                </h2>
                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                  Generic AI tools forget who you are after every tab refresh. The CareerOS Agent
                  reads your actual degree, skills, DSA progress, and goals directly from the
                  database to give explainable, honest guidance.
                </p>
                <ul className="mt-6 space-y-3 text-sm text-slate-700">
                  {[
                    "Never fabricates fake job openings, certificates, or achievements",
                    "Explains why each skill, project, or milestone is recommended",
                    "Adapts your roadmap automatically when your goals change",
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-900 p-6 text-slate-100 shadow-md">
                <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
                  <Bot className="h-5 w-5 text-indigo-400" aria-hidden="true" />
                  <span className="text-sm font-semibold">CareerOS Agent Preview</span>
                </div>
                <div className="mt-4 space-y-4 text-sm">
                  <div className="rounded-lg bg-slate-800/80 p-3.5 text-slate-200">
                    “I’m in 2nd year CSE. I know Python &amp; C, and just finished Linked Lists.
                    What should I do next for AI/ML?”
                  </div>
                  <div className="rounded-lg border border-indigo-500/30 bg-indigo-950/50 p-4 text-slate-100 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                      Grounded Next Best Action
                    </p>
                    <p className="leading-relaxed text-slate-200">
                      Since you already have Python fundamentals, focus next on{" "}
                      <strong>NumPy &amp; Pandas</strong> while continuing DSA with{" "}
                      <strong>Stacks, Queues &amp; Trees</strong>. Then build a small, real
                      dataset analysis project to showcase on GitHub.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits for Students */}
        <section id="benefits" className="border-t border-slate-200 bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  title: "Clarity Over Overwhelm",
                  body: "Stop guessing what to learn next. See your skill gaps and weekly milestones in one clean dashboard.",
                },
                {
                  title: "Proof Over Buzzwords",
                  body: "Connect your learning directly to real GitHub projects and verified portfolio milestones.",
                },
                {
                  title: "Built for College Timelines",
                  body: "Whether you are in Year 1 exploring domains or Year 3 preparing for internships, your plan fits your semester.",
                },
              ].map((b) => (
                <Card key={b.title}>
                  <CardContent className="pt-6">
                    <h3 className="text-base font-semibold text-slate-900">{b.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{b.body}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="bg-slate-900 py-16 text-white">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Ready to turn career confusion into clarity?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300">
              Create your student account, complete your 2-minute profile, and start building your
              roadmap today.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
              >
                Create Free Student Account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <Logo size="sm" />
          <p className="text-xs text-slate-500">
            CareerOS • Built for Google for Developers Build with AI Hackathon.
          </p>
        </div>
      </footer>
    </div>
  );
}
