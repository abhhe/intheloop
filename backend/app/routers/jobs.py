from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import (
    LearningProgress,
    LearningResource,
    Opportunity,
    OpportunityApplication,
    Project,
    ProjectSkill,
    StudentSkill,
    User,
)
from app.schemas.task3 import (
    InterviewPrepOut,
    InterviewQuestionItem,
    JobApplicationCreate,
    JobApplicationOut,
    JobApplicationUpdate,
    JobListingOut,
)
from app.services.matching_service import compute_skill_match
from app.services.profile_service import log_activity

router = APIRouter(prefix="/api/v1/jobs", tags=["Internships & Jobs"])


def _parse_skills(raw: str | None) -> list[str]:
    if not raw:
        return []
    return [s.strip() for s in raw.split(",") if s.strip()]


def _serialize_application(app_row: OpportunityApplication) -> JobApplicationOut:
    opp = app_row.opportunity
    return JobApplicationOut(
        id=app_row.id,
        opportunity_id=app_row.opportunity_id,
        company=opp.organization if opp else (app_row.custom_company or "Unknown Organization"),
        role_title=opp.title if opp else (app_row.custom_role or "Untitled Role"),
        location=opp.location if opp else (app_row.custom_location or "Not specified"),
        external_url=opp.source_url if opp else app_row.external_url,
        status=app_row.status,
        applied_at=app_row.applied_at,
        follow_up_date=app_row.follow_up_date,
        notes=app_row.notes,
        is_demo=opp.is_demo if opp else False,
        updated_at=app_row.updated_at,
    )


@router.get("", response_model=list[JobListingOut])
def list_jobs_and_internships(
    q: str | None = Query(default=None),
    opportunity_type: str | None = Query(default=None),
    work_mode: str | None = Query(default=None),
    location: str | None = Query(default=None),
    experience_level: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Opportunity).filter(Opportunity.opportunity_type.in_(["internship", "job"]))
    if opportunity_type and opportunity_type.lower() != "all":
        query = query.filter(Opportunity.opportunity_type == opportunity_type.lower())
    if work_mode and work_mode.lower() != "all":
        query = query.filter(Opportunity.work_mode.ilike(work_mode.strip()))
    if location and location.strip():
        query = query.filter(Opportunity.location.ilike(f"%{location.strip()}%"))
    if experience_level and experience_level.lower() != "all":
        query = query.filter(Opportunity.experience_level.ilike(f"%{experience_level.strip()}%"))

    opportunities = query.order_by(Opportunity.id.asc()).all()

    if q and q.strip():
        needle = q.strip().lower()
        opportunities = [
            o
            for o in opportunities
            if needle in o.title.lower()
            or needle in o.organization.lower()
            or needle in o.location.lower()
            or needle in (o.required_skills or "").lower()
        ]

    # Gather student's actual skills, project skills, and learning topics
    student_skills = {
        ss.skill.name.lower()
        for ss in db.query(StudentSkill)
        .options(joinedload(StudentSkill.skill))
        .filter(StudentSkill.user_id == current_user.id)
        .all()
        if ss.skill is not None
    }
    for proj in (
        db.query(Project)
        .options(selectinload(Project.project_skills).joinedload(ProjectSkill.skill))
        .filter(Project.user_id == current_user.id)
        .all()
    ):
        for ps in proj.project_skills:
            if ps.skill:
                student_skills.add(ps.skill.name.lower())
    learning_text = " ".join(
        lp.topic.lower()
        for lp in db.query(LearningProgress).filter(LearningProgress.user_id == current_user.id).all()
    )

    all_resources = db.query(LearningResource).all()
    user_apps = {
        a.opportunity_id: a
        for a in db.query(OpportunityApplication)
        .filter(
            OpportunityApplication.user_id == current_user.id,
            OpportunityApplication.opportunity_id.is_not(None),
        )
        .all()
    }

    results: list[JobListingOut] = []
    for opp in opportunities:
        req_skills = _parse_skills(opp.required_skills)
        matched, missing, match_score = compute_skill_match(req_skills, student_skills, learning_text)

        if not req_skills:
            explanation = "No specific technical skills listed; review eligibility summary before applying."
        elif matched and missing:
            explanation = (
                f"Matches {len(matched)} of {len(req_skills)} required skills ({', '.join(matched)}). "
                f"Missing: {', '.join(missing)}."
            )
        elif matched:
            explanation = f"Matches all {len(req_skills)} listed skills ({', '.join(matched)}) from your profile."
        else:
            explanation = (
                f"None of your currently saved skills match the listed requirements ({', '.join(missing)})."
            )

        suggested = [
            r.title
            for r in all_resources
            if any(m.lower() in r.title.lower() or m.lower() in r.track.lower() for m in missing)
        ][:2]

        app_row = user_apps.get(opp.id)
        results.append(
            JobListingOut(
                id=opp.id,
                title=opp.title,
                organization=opp.organization,
                opportunity_type=opp.opportunity_type,
                location=opp.location,
                work_mode=opp.work_mode,
                experience_level=opp.experience_level,
                required_skills=req_skills,
                responsibilities=opp.responsibilities,
                eligibility_summary=opp.eligibility_summary,
                source_url=opp.source_url,
                deadline=opp.deadline,
                is_demo=opp.is_demo,
                match_score=match_score,
                matched_skills=matched,
                missing_skills=missing,
                match_explanation=explanation,
                suggested_resources=suggested,
                application_id=app_row.id if app_row else None,
                application_status=app_row.status if app_row else None,
            )
        )

    results.sort(key=lambda item: item.match_score, reverse=True)
    return results


@router.get("/applications", response_model=list[JobApplicationOut])
def list_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[JobApplicationOut]:
    rows = (
        db.query(OpportunityApplication)
        .options(joinedload(OpportunityApplication.opportunity))
        .filter(OpportunityApplication.user_id == current_user.id)
        .order_by(OpportunityApplication.updated_at.desc())
        .all()
    )
    return [_serialize_application(r) for r in rows]


@router.post("/applications", response_model=JobApplicationOut, status_code=status.HTTP_201_CREATED)
def create_or_upsert_application(
    payload: JobApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.opportunity_id is not None:
        opp = db.query(Opportunity).filter(Opportunity.id == payload.opportunity_id).first()
        if not opp:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found.")
        existing = (
            db.query(OpportunityApplication)
            .filter(
                OpportunityApplication.user_id == current_user.id,
                OpportunityApplication.opportunity_id == payload.opportunity_id,
            )
            .first()
        )
        if existing:
            existing.status = payload.status
            if payload.applied_at is not None:
                existing.applied_at = payload.applied_at or None
            if payload.follow_up_date is not None:
                existing.follow_up_date = payload.follow_up_date or None
            if payload.notes is not None:
                existing.notes = payload.notes
            log_activity(db, current_user.id, "Jobs", f"Updated '{opp.title}' status to {payload.status}")
            db.commit()
            db.refresh(existing)
            return _serialize_application(existing)

        app_row = OpportunityApplication(
            user_id=current_user.id,
            opportunity_id=payload.opportunity_id,
            status=payload.status,
            applied_at=payload.applied_at,
            follow_up_date=payload.follow_up_date,
            notes=payload.notes,
        )
        db.add(app_row)
        log_activity(db, current_user.id, "Jobs", f"Tracked '{opp.title}' as {payload.status}")
        db.commit()
        db.refresh(app_row)
        return _serialize_application(app_row)

    # Manual application entry
    if not payload.custom_company or not payload.custom_role:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Both company name and role title are required for a manual application.",
        )

    app_row = OpportunityApplication(
        user_id=current_user.id,
        opportunity_id=None,
        custom_company=payload.custom_company.strip(),
        custom_role=payload.custom_role.strip(),
        custom_location=payload.custom_location.strip() if payload.custom_location else None,
        external_url=payload.external_url,
        status=payload.status,
        applied_at=payload.applied_at,
        follow_up_date=payload.follow_up_date,
        notes=payload.notes,
    )
    db.add(app_row)
    log_activity(
        db, current_user.id, "Jobs", f"Added manual application: {app_row.custom_role} at {app_row.custom_company}"
    )
    db.commit()
    db.refresh(app_row)
    return _serialize_application(app_row)


@router.patch("/applications/{app_id}", response_model=JobApplicationOut)
def update_application(
    app_id: int,
    payload: JobApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(OpportunityApplication)
        .filter(OpportunityApplication.id == app_id, OpportunityApplication.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application record not found.")

    if payload.status is not None:
        row.status = payload.status
    if payload.applied_at is not None:
        row.applied_at = payload.applied_at or None
    if payload.follow_up_date is not None:
        row.follow_up_date = payload.follow_up_date or None
    if payload.notes is not None:
        row.notes = payload.notes

    log_activity(db, current_user.id, "Jobs", f"Updated application status to {row.status}")
    db.commit()
    db.refresh(row)
    return _serialize_application(row)


@router.delete("/applications/{app_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(
    app_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(OpportunityApplication)
        .filter(OpportunityApplication.id == app_id, OpportunityApplication.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application record not found.")
    db.delete(row)
    db.commit()


@router.post("/{opportunity_id}/interview-prep", response_model=InterviewPrepOut)
def generate_interview_prep(
    opportunity_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    opp = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    if not opp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found.")

    req_skills = _parse_skills(opp.required_skills)
    student_skills = [
        ss.skill.name
        for ss in db.query(StudentSkill).filter(StudentSkill.user_id == current_user.id).all()
        if ss.skill is not None
    ]
    projects = db.query(Project).filter(Project.user_id == current_user.id).all()

    questions: list[InterviewQuestionItem] = []

    if req_skills:
        questions.append(
            InterviewQuestionItem(
                category="Technical Core",
                question=f"How would you apply {req_skills[0]} to handle the core responsibilities of {opp.title}?",
                answer_structure="1. State the core concept cleanly. 2. Walk through a real example or coursework you completed. 3. Mention trade-offs or testing.",
            )
        )
    if len(req_skills) > 1:
        questions.append(
            InterviewQuestionItem(
                category="Skill Deep-Dive",
                question=f"Explain a practical challenge you encountered while learning or using {req_skills[1]}.",
                answer_structure="Situation (what you were building) → Problem → Debugging steps → Final resolution.",
            )
        )
    if projects:
        proj_title = projects[0].title
        questions.append(
            InterviewQuestionItem(
                category="Project Walkthrough",
                question=f"Walk me through your project '{proj_title}'. What architectural decisions did you make?",
                answer_structure="Goal of the project → Tech stack choice → One technical bottleneck you solved → What you would improve next.",
            )
        )
    else:
        questions.append(
            InterviewQuestionItem(
                category="Problem Solving",
                question="Tell me about a technical assignment or lab exercise where you had to debug an unexpected failure.",
                answer_structure="Context → How you isolated the root cause → Fix applied → What you learned.",
            )
        )

    questions.append(
        InterviewQuestionItem(
            category="Behavioral (STAR)",
            question=f"Why are you interested in {opp.organization}, and what do you hope to learn during this {opp.opportunity_type}?",
            answer_structure="Your current academic focus → Specific responsibility that excites you → Skills you want to strengthen.",
        )
    )

    return InterviewPrepOut(
        role_title=opp.title,
        organization=opp.organization,
        grounded_skills=student_skills,
        questions=questions,
        note="Questions and answer structures are grounded strictly in this role's requirements and your saved CareerOS profile.",
    )
