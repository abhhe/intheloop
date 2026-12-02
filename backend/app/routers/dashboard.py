from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import StudentActivity, User
from app.schemas.profile import ActivityOut, DashboardSummaryOut
from app.services.profile_service import get_dashboard_summary

router = APIRouter(prefix="/api/v1/dashboard", tags=["Dashboard & Activity"])


@router.get("/summary", response_model=DashboardSummaryOut)
def dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_dashboard_summary(db, current_user)


@router.get("/activity", response_model=list[ActivityOut])
def list_activity(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(StudentActivity)
        .filter(StudentActivity.user_id == current_user.id)
        .order_by(StudentActivity.created_at.desc())
        .limit(25)
        .all()
    )
    return [ActivityOut.model_validate(r) for r in rows]
