from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import CareerGoal, CareerInterest, EducationDetail, User
from app.schemas.profile import (
    CareerGoalInput,
    CareerGoalOut,
    EducationInput,
    EducationOut,
    FullProfileOut,
    OnboardingRequest,
    ProfileUpdateRequest,
    SkillInput,
    SkillOut,
)
from app.services.profile_service import (
    _refresh_readiness,
    _sync_interests,
    _sync_skills,
    build_full_profile,
    log_activity,
    save_onboarding,
    update_student_profile,
)

router = APIRouter(prefix="/api/v1/profile", tags=["Student Profile"])


@router.post("/onboarding", response_model=FullProfileOut, status_code=status.HTTP_200_OK)
def complete_onboarding(
    payload: OnboardingRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return save_onboarding(db, current_user, payload)


@router.get("/me", response_model=FullProfileOut)
def get_my_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return build_full_profile(db, current_user)


@router.put("/me", response_model=FullProfileOut)
def update_my_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return update_student_profile(db, current_user, payload)


@router.get("/education", response_model=list[EducationOut])
def get_education(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.query(EducationDetail).filter(EducationDetail.user_id == current_user.id).all()
    return [EducationOut.model_validate(r) for r in rows]


@router.put("/education", response_model=EducationOut)
def upsert_education(
    payload: EducationInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(EducationDetail)
        .filter(EducationDetail.user_id == current_user.id, EducationDetail.is_primary.is_(True))
        .first()
    )
    if not row:
        row = EducationDetail(user_id=current_user.id, is_primary=True, **payload.model_dump())
        db.add(row)
    else:
        for key, value in payload.model_dump().items():
            setattr(row, key, value)
    db.flush()
    _refresh_readiness(db, current_user)
    log_activity(db, current_user.id, "Profile", "Updated education details")
    db.commit()
    db.refresh(row)
    return EducationOut.model_validate(row)


@router.get("/skills", response_model=list[SkillOut])
def get_skills(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return build_full_profile(db, current_user).skills


@router.put("/skills", response_model=list[SkillOut])
def replace_skills(
    payload: list[SkillInput],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _sync_skills(db, current_user.id, payload)
    db.flush()
    _refresh_readiness(db, current_user)
    log_activity(db, current_user.id, "Skills", f"Updated skills list ({len(payload)} skills)")
    db.commit()
    return build_full_profile(db, current_user).skills


@router.get("/interests", response_model=list[str])
def get_interests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(CareerInterest)
        .filter(CareerInterest.user_id == current_user.id)
        .order_by(CareerInterest.priority.asc())
        .all()
    )
    return [r.interest_area for r in rows]


@router.put("/interests", response_model=list[str])
def replace_interests(
    payload: list[str],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _sync_interests(db, current_user.id, payload)
    db.flush()
    _refresh_readiness(db, current_user)
    log_activity(db, current_user.id, "Discover", "Updated career interests")
    db.commit()
    return get_interests(current_user, db)


@router.get("/goals", response_model=list[CareerGoalOut])
def get_goals(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(CareerGoal)
        .filter(CareerGoal.user_id == current_user.id)
        .order_by(CareerGoal.created_at.desc())
        .all()
    )
    return [CareerGoalOut.model_validate(r) for r in rows]


@router.post("/goals", response_model=CareerGoalOut, status_code=status.HTTP_201_CREATED)
def create_goal(
    payload: CareerGoalInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(CareerGoal).filter(CareerGoal.user_id == current_user.id, CareerGoal.status == "active").update(
        {"status": "archived"}
    )
    goal = CareerGoal(
        user_id=current_user.id,
        target_role=payload.target_role.strip(),
        learning_goal=payload.learning_goal.strip(),
        timeline_months=payload.timeline_months,
        status="active",
    )
    db.add(goal)
    db.flush()
    _refresh_readiness(db, current_user)
    log_activity(db, current_user.id, "Goals", f"Set active career goal: {goal.target_role}")
    db.commit()
    db.refresh(goal)
    return CareerGoalOut.model_validate(goal)
