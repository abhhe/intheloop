from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import CareerGoal, CareerInterest, StudentSkill, User
from app.schemas.modules import DiscoverAnalysisOut, RoleMatchOut
from app.services.matching_service import ROLE_COMPETENCY_CATALOG, compute_skill_match

router = APIRouter(prefix="/api/v1/discover", tags=["Discover"])


@router.get("/analysis", response_model=DiscoverAnalysisOut)
def get_discover_analysis(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DiscoverAnalysisOut:
    student_skills_rows = (
        db.query(StudentSkill)
        .options(joinedload(StudentSkill.skill))
        .filter(StudentSkill.user_id == current_user.id)
        .all()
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
        matched, missing, match_pct = compute_skill_match(reqs, skill_lower_set)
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
