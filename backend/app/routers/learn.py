from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import LearningProgress, LearningResource, User
from app.schemas.modules import (
    LearningProgressCreate,
    LearningProgressOut,
    LearningProgressUpdate,
    LearningResourceOut,
)
from app.services.profile_service import log_activity

router = APIRouter(prefix="/api/v1/learn", tags=["Learn & Upskill"])


@router.get("/resources", response_model=list[LearningResourceOut])
def list_resources(
    track: str | None = Query(default=None),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(LearningResource)
    if track and track.lower() != "all":
        query = query.filter(LearningResource.track == track)
    rows = query.order_by(LearningResource.id.asc()).all()
    return [LearningResourceOut.model_validate(r) for r in rows]


@router.get("/progress", response_model=list[LearningProgressOut])
def list_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(LearningProgress)
        .filter(LearningProgress.user_id == current_user.id)
        .order_by(LearningProgress.updated_at.desc())
        .all()
    )
    return [LearningProgressOut.model_validate(r) for r in rows]


@router.post("/progress", response_model=LearningProgressOut, status_code=status.HTTP_201_CREATED)
def create_progress(
    payload: LearningProgressCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.resource_id is not None:
        resource = db.query(LearningResource).filter(LearningResource.id == payload.resource_id).first()
        if not resource:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning resource not found.")
        existing = (
            db.query(LearningProgress)
            .filter(
                LearningProgress.user_id == current_user.id,
                LearningProgress.resource_id == payload.resource_id,
            )
            .first()
        )
        if existing:
            return LearningProgressOut.model_validate(existing)

    progress = LearningProgress(
        user_id=current_user.id,
        resource_id=payload.resource_id,
        topic=payload.topic.strip(),
        track=payload.track.strip(),
        status=payload.status,
        progress_pct=100 if payload.status == "completed" else payload.progress_pct,
    )
    db.add(progress)
    log_activity(db, current_user.id, "Learn", f"Added learning topic: {progress.topic}")
    db.commit()
    db.refresh(progress)
    return LearningProgressOut.model_validate(progress)


@router.patch("/progress/{progress_id}", response_model=LearningProgressOut)
def update_progress(
    progress_id: int,
    payload: LearningProgressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(LearningProgress)
        .filter(LearningProgress.id == progress_id, LearningProgress.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning progress entry not found.")

    if payload.status is not None:
        row.status = payload.status
        if payload.status == "completed":
            row.progress_pct = 100
            log_activity(db, current_user.id, "Learn", f"Completed learning topic: {row.topic}")
        elif payload.status == "not_started" and payload.progress_pct is None:
            row.progress_pct = 0
    if payload.progress_pct is not None:
        row.progress_pct = payload.progress_pct

    db.commit()
    db.refresh(row)
    return LearningProgressOut.model_validate(row)


@router.delete("/progress/{progress_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_progress(
    progress_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(LearningProgress)
        .filter(LearningProgress.id == progress_id, LearningProgress.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning progress entry not found.")
    db.delete(row)
    db.commit()
