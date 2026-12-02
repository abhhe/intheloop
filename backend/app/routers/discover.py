from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import CareerGoal, CareerInterest, StudentSkill, User
from app.schemas.modules import DiscoverAnalysisOut, RoleMatchOut

router = APIRouter(prefix="/api/v1/discover", tags=["Discover"])

# Transparent, deterministic reference competency matrix (not AI-fabricated).
ROLE_COMPETENCY_CATALOG: list[dict] = [
    {
        "role": "AI/ML Engineer",
        "category": "AI / Machine Learning",
        "required_skills": ["Python", "NumPy", "Pandas", "Linear Algebra", "Scikit-learn", "DSA"],
    },
    {
        "role": "Software Engineer",
        "category": "Software Engineering",
        "required_skills": ["Python", "C", "DSA", "SQL", "Git", "System Design"],
    },
    {
        "role": "Full-Stack Developer",
        "category": "Full-Stack Web Development",
        "required_skills": ["TypeScript", "React", "Next.js", "SQL", "REST APIs", "Git"],
    },
    {
        "role": "Backend Engineer",
        "category": "Backend & Cloud Systems",
        "required_skills": ["Python", "FastAPI", "SQL", "Docker", "REST APIs", "Git"],
    },
    {
        "role": "Data Scientist",
        "category": "Data Science & Analytics",
        "required_skills": ["Python", "SQL", "Pandas", "Statistics", "Data Visualization"],
    },
]


@router.get("/analysis", response_model=DiscoverAnalysisOut)
def get_discover_analysis(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    student_skills_rows = (
        db.query(StudentSkill).filter(StudentSkill.user_id == current_user.id).all()
    )
    student_skill_names = [ss.skill.name for ss in student_skills_rows if ss.skill is not None]
    skill_lower_set = {name.lower() for name in student_skill_names}

    interests_rows = (
        db.query(CareerInterest)
        .filter(CareerInterest.user_id == current_user.id)
        .order_by(CareerInterest.priority.asc())
        .all()
    )
    interests = [row.interest_area for row in interests_rows]
    interests_lower = " ".join(interests).lower()

    active_goal = (
        db.query(CareerGoal)
        .filter(CareerGoal.user_id == current_user.id, CareerGoal.status == "active")
        .first()
    )

    roles_out: list[RoleMatchOut] = []
    for entry in ROLE_COMPETENCY_CATALOG:
        reqs: list[str] = entry["required_skills"]
        matched = [s for s in reqs if s.lower() in skill_lower_set]
        missing = [s for s in reqs if s.lower() not in skill_lower_set]
        match_pct = round((len(matched) / len(reqs)) * 100) if reqs else 0
        cat_tokens = [t.strip().lower() for t in entry["category"].split("/")]
        interest_aligned = any(tok in interests_lower for tok in cat_tokens if len(tok) > 2)

        roles_out.append(
            RoleMatchOut(
                role=entry["role"],
                category=entry["category"],
                required_skills=reqs,
                matched_skills=matched,
                missing_skills=missing,
                match_pct=match_pct,
                interest_aligned=interest_aligned,
            )
        )

    roles_out.sort(key=lambda r: (r.interest_aligned, r.match_pct), reverse=True)

    return DiscoverAnalysisOut(
        student_skills=student_skill_names,
        career_interests=interests,
        active_target_role=active_goal.target_role if active_goal else None,
        roles=roles_out,
        note="Computed deterministically from your saved skills and interests against a reference role matrix.",
    )
