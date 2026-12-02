"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, Send, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { agentApi } from "@/lib/api-client";
import type { AgentChatMessage, AgentContextOverview } from "@/types/careeros";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ErrorBanner, LoadingState } from "@/components/ui/States";

const SUGGESTED_QUESTIONS = [
  "Which career path suits my current skills?",
  "What should I learn next?",
  "What should I complete this week?",
  "Which projects should I build?",
  "Which internships match my profile?",
  "How can I improve my resume?",
];

export default function AgentPage() {
  const [overview, setOverview] = useState<AgentContextOverview | null>(null);
  const [messages, setMessages] = useState<AgentChatMessage[]>([]);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [disclaimer, setDisclaimer] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([agentApi.getOverview(), agentApi.getHistory()])
      .then(([ov, hist]) => {
        if (active) {
          setOverview(ov);
          setMessages(hist);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load AI Career Agent.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (clean.length < 2) {
      setError("Please enter a question (at least 2 characters).");
      return;
    }
    setError(null);
    setSending(true);
    try {
      const res = await agentApi.chat(clean);
      setDisclaimer(res.disclaimer);
      const [ov, hist] = await Promise.all([agentApi.getOverview(), agentApi.getHistory()]);
      setOverview(ov);
      setMessages(hist);
      setPrompt("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to get a response from CareerOS Agent.");
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessage(prompt);
  };

  const handleClear = async () => {
    setError(null);
    try {
      await agentApi.clearHistory();
      setMessages([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to clear conversation history.");
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <ModuleHeader
          title="AI Career Agent"
          description="Your stateful career strategist connected to all eight CareerOS modules."
          actions={
            messages.length > 0 ? (
              <Button variant="outline" size="sm" onClick={handleClear}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Clear History
              </Button>
            ) : undefined
          }
        />

        {error && <ErrorBanner message={error} />}
        {loading && <LoadingState label="Hydrating your student career graph..." />}

        {!loading && overview && (
          <>
            {/* Next Best Action Banner */}
            <Card className="border-indigo-200 bg-indigo-50/40">
              <CardContent className="pt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="indigo">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Next Best Action
                    </Badge>
                    <Badge
                      tone={
                        overview.next_best_action.priority === "High"
                          ? "rose"
                          : overview.next_best_action.priority === "Medium"
                            ? "amber"
                            : "neutral"
                      }
                    >
                      {overview.next_best_action.priority} Priority
                    </Badge>
                    <Badge tone="neutral">{overview.next_best_action.estimated_effort}</Badge>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {overview.next_best_action.title}
                  </h2>
                  <p className="text-sm text-slate-600 max-w-2xl">
                    {overview.next_best_action.why_it_matters}
                  </p>
                </div>

                <Link
                  href={overview.next_best_action.href}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shrink-0"
                >
                  Go to {overview.next_best_action.module_name}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-3">
              {/* Connected Context Sidebar */}
              <Card>
                <CardHeader>
                  <CardTitle>Connected Career Graph</CardTitle>
                  <CardDescription>Live data across all modules</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Student</span>
                    <span className="font-medium text-slate-900">{overview.student_name}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Target Role</span>
                    <span className="font-medium text-slate-900">
                      {overview.target_role || "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Skills Saved</span>
                    <span className="font-medium text-slate-900">{overview.skills_count}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Pending Milestones</span>
                    <span className="font-medium text-slate-900">
                      {overview.pending_milestones_count}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Projects</span>
                    <span className="font-medium text-slate-900">{overview.projects_count}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Resumes</span>
                    <span className="font-medium text-slate-900">{overview.resumes_count}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Tracked Applications</span>
                    <span className="font-medium text-slate-900">
                      {overview.applications_count}
                    </span>
                  </div>

                  <div className="pt-2">
                    <Badge tone={overview.ai_provider_configured ? "emerald" : "neutral"}>
                      {overview.ai_provider_configured
                        ? "Gemini AI Connected"
                        : "Deterministic Profile Engine"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Chat Console */}
              <Card className="lg:col-span-2 flex flex-col">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    CareerOS Agent Conversation
                  </CardTitle>
                  <CardDescription>
                    Answers are grounded strictly in your database records—never fabricated.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col justify-between pt-4 space-y-4">
                  {/* Suggested Questions */}
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTED_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={sending}
                        onClick={() => sendMessage(q)}
                        className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  {/* Messages */}
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {messages.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
                        Ask a question below or click any suggested prompt above to get started.
                      </div>
                    ) : (
                      messages.map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-xl px-4 py-3 text-sm space-y-2 ${
                            m.role === "user"
                              ? "ml-auto max-w-[85%] bg-indigo-600 text-white"
                              : "mr-auto max-w-[90%] bg-slate-100 text-slate-800"
                          }`}
                        >
                          <p className="whitespace-pre-wrap leading-relaxed">{m.message}</p>
                          {m.role === "assistant" && m.recommended_actions.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {m.recommended_actions.map((act) => (
                                <Link
                                  key={act.href}
                                  href={act.href}
                                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                                >
                                  {act.label}
                                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {disclaimer && <p className="text-[11px] text-slate-500">{disclaimer}</p>}

                  <form onSubmit={handleSubmit} className="flex gap-2 pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      aria-label="Ask the AI Career Agent"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Ask about your career path, next skill, roadmap, projects, resume, or internships..."
                      className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                    <Button type="submit" loading={sending}>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Send
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
