import json
from pydantic import BaseModel

from app.core.config import get_settings
from app.schemas.task4 import AgentActionLink, NextBestActionOut

MODULE_LINKS: dict[str, AgentActionLink] = {
    "discover": AgentActionLink(label="Open Discover", module_name="Discover", href="/dashboard/discover"),
    "roadmap": AgentActionLink(label="Open Roadmap", module_name="Roadmap", href="/dashboard/roadmap"),
    "learn": AgentActionLink(label="Open Learn & Upskill", module_name="Learn & Upskill", href="/dashboard/learn"),
    "build": AgentActionLink(label="Open Build & Showcase", module_name="Build & Showcase", href="/dashboard/build"),
    "opportunities": AgentActionLink(label="Open Opportunities", module_name="Opportunities", href="/dashboard/opportunities"),
    "identity": AgentActionLink(label="Open Professional Identity", module_name="Professional Identity", href="/dashboard/identity"),
    "jobs": AgentActionLink(label="Open Internships & Jobs", module_name="Internships & Jobs", href="/dashboard/jobs"),
    "profile": AgentActionLink(label="Update Profile", module_name="Student Profile", href="/dashboard/profile"),
    "onboarding": AgentActionLink(label="Complete Onboarding", module_name="Onboarding", href="/onboarding"),
}


class _GeminiStructuredReply(BaseModel):
    reply: str
    action_modules: list[str] = []


def compute_next_best_action(ctx: dict, source_mode: str = "deterministic_profile_engine") -> NextBestActionOut:
    student = ctx["student"]
    skills = ctx["skills"]
    goal = ctx["active_goal"]
    gaps = ctx["skill_gaps"]
    rm = ctx["roadmaps"]
    learning = ctx["learning"]
    projects = ctx["projects"]
    identity = ctx["identity"]
    jobs_info = ctx["opportunities_and_jobs"]

    if not student["onboarding_completed"] or len(skills) == 0:
        return NextBestActionOut(
            title="Complete your student profile & skills inventory",
            why_it_matters="CareerOS needs your academic year, branch, and current skills to tailor your roadmap and job matches.",
            priority="High",
            estimated_effort="3 mins",
            module_name="Onboarding",
            href="/onboarding" if not student["onboarding_completed"] else "/dashboard/profile",
            source_mode=source_mode,
        )

    if rm["total_milestones"] == 0:
        role_label = goal["target_role"] if goal else "your target role"
        return NextBestActionOut(
            title=f"Generate your preparation roadmap for {role_label}",
            why_it_matters="A structured weekly & monthly plan turns your skill gaps into concrete, trackable milestones.",
            priority="High",
            estimated_effort="2 mins",
            module_name="Roadmap",
            href="/dashboard/roadmap",
            source_mode=source_mode,
        )

    if gaps and len(learning["in_progress_topics"]) == 0:
        return NextBestActionOut(
            title=f"Start learning {gaps[0]} to close your top skill gap",
            why_it_matters=f"{gaps[0]} is required for {goal['target_role'] if goal else 'your target role'} and is not yet in your skills or active learning tracker.",
            priority="High",
            estimated_effort="45 mins",
            module_name="Learn & Upskill",
            href="/dashboard/learn",
            source_mode=source_mode,
        )

    if rm["pending_milestones"]:
        next_ms = rm["pending_milestones"][0]
        return NextBestActionOut(
            title=f"Complete roadmap milestone: {next_ms}",
            why_it_matters=f"You have {len(rm['pending_milestones'])} pending milestone(s); finishing this keeps your weekly momentum on track.",
            priority="High",
            estimated_effort="1–2 hours",
            module_name="Roadmap",
            href="/dashboard/roadmap",
            source_mode=source_mode,
        )

    if projects["count"] == 0:
        skill_hint = skills[0]["name"] if skills else "your core stack"
        return NextBestActionOut(
            title=f"Start a portfolio project using {skill_hint}",
            why_it_matters="Recruiters and internship screeners look for real GitHub projects proving you can apply your skills.",
            priority="High",
            estimated_effort="2–4 hours",
            module_name="Build & Showcase",
            href="/dashboard/build",
            source_mode=source_mode,
        )

    if identity["resumes_count"] == 0 or not identity["has_linkedin"]:
        return NextBestActionOut(
            title="Upload & analyze your resume and link LinkedIn",
            why_it_matters="Having an analyzed resume and LinkedIn URL prepares you to apply immediately when matching internships open.",
            priority="Medium",
            estimated_effort="10 mins",
            module_name="Professional Identity",
            href="/dashboard/identity",
            source_mode=source_mode,
        )

    if jobs_info["applied_count"] == 0 and jobs_info["top_matched_jobs"]:
        top_job = jobs_info["top_matched_jobs"][0]
        return NextBestActionOut(
            title=f"Review match & prepare for {top_job['title']}",
            why_it_matters=f"Currently {top_job['match_score']}% matched with your profile. Review missing skills or practice interview questions.",
            priority="Medium",
            estimated_effort="20 mins",
            module_name="Internships & Jobs",
            href="/dashboard/jobs",
            source_mode=source_mode,
        )

    return NextBestActionOut(
        title="Practice role-specific interview questions",
        why_it_matters="Your profile, roadmap, and projects are active—sharpening interview answers is your highest-leverage next step.",
        priority="Medium",
        estimated_effort="20 mins",
        module_name="Internships & Jobs",
        href="/dashboard/jobs",
        source_mode=source_mode,
    )


def _deterministic_agent_reply(user_message: str, ctx: dict) -> tuple[str, list[AgentActionLink]]:
    q = user_message.lower()
    name = ctx["student"]["full_name"]
    skill_names = [s["name"] for s in ctx["skills"]]
    goal = ctx["active_goal"]
    target_role = goal["target_role"] if goal else "Software Engineer"
    gaps = ctx["skill_gaps"]
    rm = ctx["roadmaps"]
    learning = ctx["learning"]
    projects = ctx["projects"]
    identity = ctx["identity"]
    jobs_info = ctx["opportunities_and_jobs"]

    if any(k in q for k in ["career path", "suit", "discover", "role", "strength"]):
        if not skill_names:
            return (
                f"{name}, you haven't added any technical skills yet. Add your languages and interests first so I can evaluate matching career paths honestly.",
                [MODULE_LINKS["profile"], MODULE_LINKS["discover"]],
            )
        interests_str = ", ".join(ctx["career_interests"]) if ctx["career_interests"] else "Software Engineering"
        return (
            f"Based on your saved skills ({', '.join(skill_names)}) and interests ({interests_str}), "
            f"your active target role is **{target_role}**. "
            + (
                f"To strengthen your fit, focus on closing these gaps: {', '.join(gaps[:4])}."
                if gaps
                else "You already cover the core reference skills for this role—focus on building projects."
            ),
            [MODULE_LINKS["discover"], MODULE_LINKS["roadmap"]],
        )

    if any(k in q for k in ["learn next", "course", "upskill", "dsa", "study", "missing"]):
        if gaps:
            res_hint = (
                f" Suggested catalog resource: {learning['suggested_resources'][0]}."
                if learning["suggested_resources"]
                else ""
            )
            return (
                f"For **{target_role}**, your top missing skills compared to your current profile ({', '.join(skill_names) or 'none saved'}) are: "
                f"**{', '.join(gaps[:4])}**. Start with **{gaps[0]}** in Learn & Upskill.{res_hint}",
                [MODULE_LINKS["learn"], MODULE_LINKS["discover"]],
            )
        return (
            f"Your saved skills already cover the core checklist for {target_role}. "
            f"Track advanced topics or DSA practice in Learn & Upskill.",
            [MODULE_LINKS["learn"]],
        )

    if any(k in q for k in ["this week", "roadmap", "milestone", "plan"]):
        if rm["pending_milestones"]:
            top_ms = "; ".join(rm["pending_milestones"][:2])
            return (
                f"You currently have {rm['completed_count']}/{rm['total_milestones']} roadmap milestones completed. "
                f"This week, focus on: **{top_ms}**.",
                [MODULE_LINKS["roadmap"]],
            )
        return (
            f"You don't have any pending roadmap milestones right now. Generate or add weekly milestones for **{target_role}** in Roadmap.",
            [MODULE_LINKS["roadmap"]],
        )

    if any(k in q for k in ["project", "build", "github", "portfolio"]):
        if projects["count"] > 0:
            return (
                f"You have {projects['count']} project(s) recorded ({', '.join(projects['titles'][:3])}). "
                f"Ensure completed projects are marked public with verified GitHub links in Build & Showcase.",
                [MODULE_LINKS["build"]],
            )
        return (
            f"You haven't added any projects yet. Using your skills ({', '.join(skill_names[:3]) or 'starter stack'}), "
            f"visit Build & Showcase to pick a profile-matched starter project and link your GitHub repository.",
            [MODULE_LINKS["build"]],
        )

    if any(k in q for k in ["hackathon", "opportunit", "event", "competition", "scholarship"]):
        return (
            f"Explore student hackathons and workshops in Opportunities. You currently have {jobs_info['applications_count']} tracked opportunity/job record(s).",
            [MODULE_LINKS["opportunities"]],
        )

    if any(k in q for k in ["resume", "linkedin", "cv", "identity"]):
        missing_notes = (
            " Key gaps detected in your latest resume analysis: " + "; ".join(identity["resume_missing_info"][:2])
            if identity["resume_missing_info"]
            else ""
        )
        return (
            f"You currently have {identity['resumes_count']} uploaded resume(s) and LinkedIn is "
            f"{'connected' if identity['has_linkedin'] else 'not yet connected'}.{missing_notes} "
            f"Use Professional Identity to analyze your resume against {target_role} without inventing achievements.",
            [MODULE_LINKS["identity"]],
        )

    if any(k in q for k in ["internship", "job", "interview", "apply", "eligib"]):
        if jobs_info["top_matched_jobs"]:
            top = jobs_info["top_matched_jobs"][0]
            demo_tag = " (Sample Listing)" if top["is_demo"] else ""
            return (
                f"Your highest skill-matched listing right now is **{top['title']}{demo_tag}** at {top['organization']} "
                f"({top['match_score']}% skill match). "
                + (
                    f"Missing skills for it: {', '.join(top['missing_skills'])}. "
                    if top["missing_skills"]
                    else ""
                )
                + "You can also practice role-specific interview questions in Internships & Jobs.",
                [MODULE_LINKS["jobs"], MODULE_LINKS["learn"]],
            )
        return (
            "Visit Internships & Jobs to search roles, log external applications, and generate interview prep.",
            [MODULE_LINKS["jobs"]],
        )

    # General profile-grounded summary
    return (
        f"Here is your current CareerOS snapshot, {name}: Readiness **{ctx['student']['readiness_score']}%**, "
        f"Target Role **{target_role}**, **{len(skill_names)}** saved skill(s), **{rm['completed_count']}/{rm['total_milestones']}** roadmap milestones, "
        f"and **{projects['count']}** project(s). Ask me about your career path, what to learn next, projects to build, resume tips, or internship prep!",
        [MODULE_LINKS["discover"], MODULE_LINKS["roadmap"], MODULE_LINKS["jobs"]],
    )


def generate_agent_reply(user_message: str, ctx: dict) -> tuple[str, list[AgentActionLink], str]:
    settings = get_settings()
    if settings.GEMINI_API_KEY:
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(
                api_key=settings.GEMINI_API_KEY,
                http_options=types.HttpOptions(timeout=18000),
            )
            system_instruction = (
                "You are the CareerOS AI Career Agent for college students. "
                "STRICT RULES: Only use facts present in the provided student_context JSON. "
                "NEVER invent achievements, skills, certifications, job vacancies, or application statuses. "
                "If a job listing has is_demo=true, clearly note it is a sample listing. "
                "Return valid JSON matching: {\"reply\": string, \"action_modules\": list[string]} "
                "where action_modules only uses keys from: discover, roadmap, learn, build, opportunities, identity, jobs, profile."
            )
            prompt = (
                f"Student Context JSON:\n{json.dumps(ctx)}\n\n"
                f"Student Question:\n{user_message}"
            )
            response = client.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    response_mime_type="application/json",
                    temperature=0.3,
                ),
            )
            raw_text = (response.text or "").strip()
            parsed = _GeminiStructuredReply.model_validate_json(raw_text)
            actions = [
                MODULE_LINKS[key]
                for key in parsed.action_modules
                if key in MODULE_LINKS
            ][:3]
            if not actions:
                actions = [MODULE_LINKS["roadmap"]]
            return parsed.reply, actions, "gemini_ai"
        except Exception:
            # Graceful fallback if Gemini times out, hits rate limit, or returns invalid JSON
            pass

    reply, actions = _deterministic_agent_reply(user_message, ctx)
    return reply, actions, "deterministic_fallback"
