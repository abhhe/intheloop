from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import Opportunity, OpportunityApplication, User
from app.schemas.modules import (
    OpportunityApplicationOut,
    OpportunityOut,
    OpportunityStatusUpdate,
)
from app.services.profile_service import log_activity

router = APIRouter(prefix="/api/v1/opportunities", tags=["Opportunities"])


@router.get("", response_model=list[OpportunityOut])
def list_opportunities(
    q: str | None = Query(default=None),
    opportunity_type: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[OpportunityOut]:
    query = db.query(Opportunity)
    if opportunity_type and opportunity_type.lower() != "all":
        query = query.filter(Opportunity.opportunity_type == opportunity_type.lower())
    opportunities = query.order_by(Opportunity.id.asc()).all()

    if q and q.strip():
        needle = q.strip().lower()
        opportunities = [
            o
            for o in opportunities
            if needle in o.title.lower()
            or needle in o.organization.lower()
            or needle in o.location.lower()
            or needle in (o.eligibility_summary or "").lower()
        ]

    user_apps = {
        app_row.opportunity_id: app_row
        for app_row in db.query(OpportunityApplication)
        .filter(OpportunityApplication.user_id == current_user.id)
        .all()
    }

    result: list[OpportunityOut] = []
    for opp in opportunities:
        app_row = user_apps.get(opp.id)
        result.append(
            OpportunityOut(
                id=opp.id,
                title=opp.title,
                organization=opp.organization,
                opportunity_type=opp.opportunity_type,
                location=opp.location,
                eligibility_summary=opp.eligibility_summary,
                source_url=opp.source_url,
                deadline=opp.deadline,
                is_demo=opp.is_demo,
                application_status=app_row.status if app_row else None,
                application_notes=app_row.notes if app_row else None,
            )
        )
    return result


@router.put("/{opportunity_id}/status", response_model=OpportunityApplicationOut)
def upsert_opportunity_status(
    opportunity_id: int,
    payload: OpportunityStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    opp = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    if not opp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found.")

    app_row = (
        db.query(OpportunityApplication)
        .filter(
            OpportunityApplication.user_id == current_user.id,
            OpportunityApplication.opportunity_id == opportunity_id,
        )
        .first()
    )
    if not app_row:
        app_row = OpportunityApplication(
            user_id=current_user.id,
            opportunity_id=opportunity_id,
            status=payload.status,
            notes=payload.notes,
        )
        db.add(app_row)
    else:
        app_row.status = payload.status
        if payload.notes is not None:
            app_row.notes = payload.notes

    log_activity(db, current_user.id, "Opportunities", f"Marked '{opp.title}' as {payload.status}")
    db.commit()
    db.refresh(app_row)
    return OpportunityApplicationOut.model_validate(app_row)


@router.delete("/{opportunity_id}/status", status_code=status.HTTP_204_NO_CONTENT)
def remove_opportunity_status(
    opportunity_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    app_row = (
        db.query(OpportunityApplication)
        .filter(
            OpportunityApplication.user_id == current_user.id,
            OpportunityApplication.opportunity_id == opportunity_id,
        )
        .first()
    )
    if not app_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved opportunity not found.")
    db.delete(app_row)
    db.commit()
