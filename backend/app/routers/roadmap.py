from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import Roadmap, RoadmapMilestone, StudentSkill, User
from app.routers.discover import ROLE_COMPETENCY_CATALOG
from app.schemas.modules import (
    MilestoneCreate,
    MilestoneUpdate,
    RoadmapCreate,
    RoadmapMilestoneOut,
    RoadmapOut,
)
from app.services.profile_service import log_activity

router = APIRouter(prefix="/api/v1/roadmap", tags=["Roadmap"])


def _serialize_roadmap(roadmap: Roadmap) -> RoadmapOut:
    milestones = sorted(roadmap.milestones, key=lambda m: (m.order_index, m.id))
    total = len(milestones)
    completed = sum(1 for m in milestones if m.status == "completed")
    pct = round((completed / total) * 100) if total > 0 else 0
    return RoadmapOut(
        id=roadmap.id,
        title=roadmap.title,
        target_role=roadmap.target_role,
        status=roadmap.status,
        completed_count=completed,
        total_count=total,
        progress_pct=pct,
        milestones=[RoadmapMilestoneOut.model_validate(m) for m in milestones],
    )


@router.get("", response_model=list[RoadmapOut])
def list_roadmaps(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Roadmap)
        .filter(Roadmap.user_id == current_user.id)
        .order_by(Roadmap.created_at.desc())
        .all()
    )
    return [_serialize_roadmap(r) for r in rows]


@router.post("", response_model=RoadmapOut, status_code=status.HTTP_201_CREATED)
def create_roadmap(
    payload: RoadmapCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    roadmap = Roadmap(
        user_id=current_user.id,
        title=payload.title.strip(),
        target_role=payload.target_role.strip(),
        status="active",
    )
    db.add(roadmap)
    db.flush()

    if payload.seed_from_skill_gaps:
        student_skills = {
            ss.skill.name.lower()
            for ss in db.query(StudentSkill).filter(StudentSkill.user_id == current_user.id).all()
            if ss.skill is not None
        }
        matched_entry = next(
            (e for e in ROLE_COMPETENCY_CATALOG if e["role"].lower() == payload.target_role.strip().lower()),
            None,
        )
        missing = (
            [s for s in matched_entry["required_skills"] if s.lower() not in student_skills]
            if matched_entry
            else []
        )

        starter_titles: list[tuple[str, str]] = []
        for idx, skill in enumerate(missing[:3]):
            phase = "weekly" if idx < 2 else "monthly"
            starter_titles.append((f"Learn core fundamentals of {skill}", phase))
        starter_titles.append((f"Build 1 portfolio project aligned with {payload.target_role.strip()}", "monthly"))

        for order_idx, (title, phase_type) in enumerate(starter_titles):
            db.add(
                RoadmapMilestone(
                    roadmap_id=roadmap.id,
                    title=title,
                    description="Generated from your current skill-gap profile.",
                    phase_type=phase_type,
                    status="pending",
                    order_index=order_idx,
                )
            )

    log_activity(db, current_user.id, "Roadmap", f"Created roadmap: {roadmap.title}")
    db.commit()
    db.refresh(roadmap)
    return _serialize_roadmap(roadmap)


@router.post("/{roadmap_id}/milestones", response_model=RoadmapMilestoneOut, status_code=status.HTTP_201_CREATED)
def add_milestone(
    roadmap_id: int,
    payload: MilestoneCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    roadmap = (
        db.query(Roadmap)
        .filter(Roadmap.id == roadmap_id, Roadmap.user_id == current_user.id)
        .first()
    )
    if not roadmap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Roadmap not found.")

    next_index = len(roadmap.milestones)
    milestone = RoadmapMilestone(
        roadmap_id=roadmap.id,
        title=payload.title.strip(),
        description=payload.description.strip() if payload.description else None,
        phase_type=payload.phase_type,
        status="pending",
        order_index=next_index,
    )
    db.add(milestone)
    log_activity(db, current_user.id, "Roadmap", f"Added milestone: {milestone.title}")
    db.commit()
    db.refresh(milestone)
    return RoadmapMilestoneOut.model_validate(milestone)


@router.patch("/milestones/{milestone_id}", response_model=RoadmapMilestoneOut)
def update_milestone(
    milestone_id: int,
    payload: MilestoneUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    milestone = (
        db.query(RoadmapMilestone)
        .join(Roadmap, RoadmapMilestone.roadmap_id == Roadmap.id)
        .filter(RoadmapMilestone.id == milestone_id, Roadmap.user_id == current_user.id)
        .first()
    )
    if not milestone:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Milestone not found.")

    if payload.title is not None:
        milestone.title = payload.title.strip()
    if payload.description is not None:
        milestone.description = payload.description.strip() or None
    if payload.phase_type is not None:
        milestone.phase_type = payload.phase_type
    if payload.status is not None:
        milestone.status = payload.status
        if payload.status == "completed":
            log_activity(db, current_user.id, "Roadmap", f"Completed milestone: {milestone.title}")

    db.commit()
    db.refresh(milestone)
    return RoadmapMilestoneOut.model_validate(milestone)


@router.delete("/milestones/{milestone_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_milestone(
    milestone_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    milestone = (
        db.query(RoadmapMilestone)
        .join(Roadmap, RoadmapMilestone.roadmap_id == Roadmap.id)
        .filter(RoadmapMilestone.id == milestone_id, Roadmap.user_id == current_user.id)
        .first()
    )
    if not milestone:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Milestone not found.")

    db.delete(milestone)
    db.commit()
