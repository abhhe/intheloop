import json
from sqlalchemy.orm import Session

from app.models.entities import (
    CareerGoal,
    CareerInterest,
    EducationDetail,
    LearningProgress,
    LearningResource,
    Opportunity,
    OpportunityApplication,
    Project,
    Resume,
    ResumeAnalysis,
    Roadmap,
    RoadmapMilestone,
    StudentProfile,
    StudentSkill,
    User,
)
from app.routers.discover import ROLE_COMPETENCY_CATALOG


def build_student_context(db: Session, user: User) -> dict:
    """
    Compile a grounded, read-only snapshot of the authenticated student's
    database state across all CareerOS modules. Never fabricates data.
    """
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    education = db.query(EducationDetail).filter(EducationDetail.user_id == user.id).all()
    student_skills = db.query(StudentSkill).filter(StudentSkill.user_id == user.id).all()
    interests = (
        db.query(CareerInterest)
        .filter(CareerInterest.user_id == user.id)
        .order_by(CareerInterest.priority.asc())
        .all()
    )
    active_goal = (
        db.query(CareerGoal)
        .filter(CareerGoal.user_id == user.id, CareerGoal.status == "active")
        .first()
    )

    skills_list = [
        {
            "name": ss.skill.name,
            "proficiency": ss.proficiency,
            "level": ss.proficiency_level,
        }
        for ss in student_skills
        if ss.skill is not None
    ]
    skill_lower_set = {s["name"].lower() for s in skills_list}

    # Skill gaps for active goal (or default first role)
    target_role = active_goal.target_role if active_goal else None
    role_entry = next(
        (e for e in ROLE_COMPETENCY_CATALOG if target_role and e["role"].lower() == target_role.lower()),
        ROLE_COMPETENCY_CATALOG[0],
    )
    missing_skills = [s for s in role_entry["required_skills"] if s.lower() not in skill_lower_set]

    # Roadmaps & milestones
    roadmaps = db.query(Roadmap).filter(Roadmap.user_id == user.id).all()
    roadmap_ids = [r.id for r in roadmaps]
    milestones = (
        db.query(RoadmapMilestone)
        .filter(RoadmapMilestone.roadmap_id.in_(roadmap_ids))
        .order_by(RoadmapMilestone.order_index.asc())
        .all()
        if roadmap_ids
        else []
    )
    pending_milestones = [m.title for m in milestones if m.status != "completed"]
    completed_milestones = [m.title for m in milestones if m.status == "completed"]

    # Learning progress
    learning_rows = db.query(LearningProgress).filter(LearningProgress.user_id == user.id).all()
    in_progress_topics = [lp.topic for lp in learning_rows if lp.status != "completed"]
    completed_topics = [lp.topic for lp in learning_rows if lp.status == "completed"]

    resources = db.query(LearningResource).all()
    suggested_resources = [
        r.title
        for r in resources
        if any(ms.lower() in r.title.lower() or ms.lower() in r.track.lower() for ms in missing_skills)
    ][:3]

    # Projects
    projects = db.query(Project).filter(Project.user_id == user.id).all()
    completed_projects = [p.title for p in projects if p.status == "completed"]

    # Identity (Resumes & LinkedIn)
    resumes = db.query(Resume).filter(Resume.user_id == user.id).all()
    latest_analysis = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.user_id == user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .first()
    )
    resume_missing_info: list[str] = []
    if latest_analysis:
        try:
            parsed = json.loads(latest_analysis.analysis_json)
            resume_missing_info = parsed.get("missing_information", [])
        except Exception:
            resume_missing_info = []

    # Opportunities & Jobs
    apps = db.query(OpportunityApplication).filter(OpportunityApplication.user_id == user.id).all()
    jobs = db.query(Opportunity).filter(Opportunity.opportunity_type.in_(["internship", "job"])).all()
    top_jobs: list[dict] = []
    for job in jobs:
        reqs = [s.strip() for s in (job.required_skills or "").split(",") if s.strip()]
        matched = [s for s in reqs if s.lower() in skill_lower_set]
        missing = [s for s in reqs if s.lower() not in skill_lower_set]
        score = round((len(matched) / len(reqs)) * 100) if reqs else 0
        top_jobs.append(
            {
                "title": job.title,
                "organization": job.organization,
                "match_score": score,
                "missing_skills": missing,
                "is_demo": job.is_demo,
            }
        )
    top_jobs.sort(key=lambda j: j["match_score"], reverse=True)

    return {
        "student": {
            "full_name": user.full_name,
            "onboarding_completed": user.onboarding_completed,
            "readiness_score": profile.readiness_score if profile else 0,
            "headline": profile.headline if profile else None,
            "github_username": profile.github_username if profile else None,
            "has_linkedin": bool(profile and profile.linkedin_url),
        },
        "education": [
            {
                "college": e.college_name,
                "degree": e.degree,
                "branch": e.branch,
                "academic_year": e.academic_year,
            }
            for e in education
        ],
        "skills": skills_list,
        "career_interests": [i.interest_area for i in interests],
        "active_goal": (
            {
                "target_role": active_goal.target_role,
                "learning_goal": active_goal.learning_goal,
                "timeline_months": active_goal.timeline_months,
            }
            if active_goal
            else None
        ),
        "skill_gaps": missing_skills,
        "roadmaps": {
            "count": len(roadmaps),
            "total_milestones": len(milestones),
            "completed_count": len(completed_milestones),
            "pending_milestones": pending_milestones,
        },
        "learning": {
            "in_progress_topics": in_progress_topics,
            "completed_topics": completed_topics,
            "suggested_resources": suggested_resources,
        },
        "projects": {
            "count": len(projects),
            "completed_count": len(completed_projects),
            "titles": [p.title for p in projects],
        },
        "identity": {
            "resumes_count": len(resumes),
            "resume_missing_info": resume_missing_info,
            "has_linkedin": bool(profile and profile.linkedin_url),
        },
        "opportunities_and_jobs": {
            "applications_count": len(apps),
            "applied_count": sum(1 for a in apps if a.status in {"applied", "assessment", "interview", "offer"}),
            "top_matched_jobs": top_jobs[:3],
        },
    }
