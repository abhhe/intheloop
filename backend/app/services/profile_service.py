import json
from sqlalchemy.orm import Session, joinedload

from app.models.entities import (
    CareerGoal,
    CareerInterest,
    EducationDetail,
    OpportunityApplication,
    Project,
    Roadmap,
    RoadmapMilestone,
    Skill,
    StudentActivity,
    StudentProfile,
    StudentSkill,
    User,
)
from app.schemas.profile import (
    ActivityOut,
    CareerGoalOut,
    DashboardStats,
    DashboardSummaryOut,
    EducationOut,
    FullProfileOut,
    OnboardingRequest,
    ProfileUpdateRequest,
    SkillInput,
    SkillOut,
    StudentProfileOut,
)


def _parse_roles(raw_roles: str | None) -> list[str]:
    if not raw_roles:
        return []
    try:
        parsed = json.loads(raw_roles)
        if isinstance(parsed, list):
            return [str(r) for r in parsed]
    except json.JSONDecodeError:
        pass
    return [r.strip() for r in raw_roles.split(",") if r.strip()]


def _compute_readiness_score(
    education_count: int,
    skills_count: int,
    interests_count: int,
    goals_count: int,
    has_links: bool,
) -> int:
    """Deterministic profile readiness score (0-100) from verified profile completeness."""
    score = 0
    if education_count > 0:
        score += 20
    score += min(skills_count * 8, 40)
    if interests_count > 0:
        score += 15
    if goals_count > 0:
        score += 15
    if has_links:
        score += 10
    return min(score, 100)


def log_activity(db: Session, user_id: int, module_name: str, action: str, details: str | None = None) -> None:
    entry = StudentActivity(
        user_id=user_id,
        module_name=module_name,
        action=action,
        details=details,
    )
    db.add(entry)


def _sync_skills(db: Session, user_id: int, skill_inputs: list[SkillInput]) -> None:
    db.query(StudentSkill).filter(StudentSkill.user_id == user_id).delete()
    seen_names: set[str] = set()
    for item in skill_inputs:
        clean_name = item.name.strip()
        lowered = clean_name.lower()
        if not clean_name or lowered in seen_names:
            continue
        seen_names.add(lowered)

        skill = db.query(Skill).filter(Skill.name.ilike(clean_name)).first()
        if not skill:
            skill = Skill(name=clean_name, category=item.category.strip() or "Technical")
            db.add(skill)
            db.flush()

        db.add(
            StudentSkill(
                user_id=user_id,
                skill_id=skill.id,
                proficiency=item.proficiency.strip() or "Beginner",
                proficiency_level=item.proficiency_level,
                verified_source="self",
            )
        )


def _sync_interests(db: Session, user_id: int, interests: list[str]) -> None:
    db.query(CareerInterest).filter(CareerInterest.user_id == user_id).delete()
    seen: set[str] = set()
    for idx, raw in enumerate(interests):
        clean = raw.strip()
        if not clean or clean.lower() in seen:
            continue
        seen.add(clean.lower())
        db.add(CareerInterest(user_id=user_id, interest_area=clean, priority=idx + 1))


def _refresh_readiness(db: Session, user: User) -> None:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if not profile:
        return
    edu_count = db.query(EducationDetail).filter(EducationDetail.user_id == user.id).count()
    skills_count = db.query(StudentSkill).filter(StudentSkill.user_id == user.id).count()
    interests_count = db.query(CareerInterest).filter(CareerInterest.user_id == user.id).count()
    goals_count = db.query(CareerGoal).filter(CareerGoal.user_id == user.id).count()
    has_links = bool(profile.github_username or profile.linkedin_url or profile.portfolio_url)
    profile.readiness_score = _compute_readiness_score(
        edu_count, skills_count, interests_count, goals_count, has_links
    )


def build_full_profile(db: Session, user: User) -> FullProfileOut:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    education = (
        db.query(EducationDetail)
        .filter(EducationDetail.user_id == user.id)
        .order_by(EducationDetail.is_primary.desc(), EducationDetail.id.asc())
        .all()
    )
    student_skills = (
        db.query(StudentSkill)
        .options(joinedload(StudentSkill.skill))
        .filter(StudentSkill.user_id == user.id)
        .all()
    )
    interests = (
        db.query(CareerInterest)
        .filter(CareerInterest.user_id == user.id)
        .order_by(CareerInterest.priority.asc())
        .all()
    )
    goals = (
        db.query(CareerGoal)
        .filter(CareerGoal.user_id == user.id)
        .order_by(CareerGoal.created_at.desc())
        .all()
    )

    profile_out = StudentProfileOut(
        headline=profile.headline if profile else None,
        bio=profile.bio if profile else None,
        github_username=profile.github_username if profile else None,
        linkedin_url=profile.linkedin_url if profile else None,
        portfolio_url=profile.portfolio_url if profile else None,
        preferred_roles=_parse_roles(profile.preferred_roles) if profile else [],
        readiness_score=profile.readiness_score if profile else 0,
    )

    skills_out = [
        SkillOut(
            id=ss.skill.id,
            name=ss.skill.name,
            category=ss.skill.category,
            proficiency=ss.proficiency,
            proficiency_level=ss.proficiency_level,
            verified_source=ss.verified_source,
        )
        for ss in student_skills
        if ss.skill is not None
    ]

    return FullProfileOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        onboarding_completed=user.onboarding_completed,
        profile=profile_out,
        education=[EducationOut.model_validate(e) for e in education],
        skills=skills_out,
        career_interests=[i.interest_area for i in interests],
        career_goals=[CareerGoalOut.model_validate(g) for g in goals],
    )


def save_onboarding(db: Session, user: User, data: OnboardingRequest) -> FullProfileOut:
    user.full_name = data.full_name.strip()
    user.onboarding_completed = True

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if not profile:
        profile = StudentProfile(user_id=user.id)
        db.add(profile)
    profile.preferred_roles = json.dumps([r.strip() for r in data.preferred_roles if r.strip()])
    profile.headline = f"{data.degree} {data.branch} • Year {data.academic_year}"

    primary_edu = (
        db.query(EducationDetail)
        .filter(EducationDetail.user_id == user.id, EducationDetail.is_primary.is_(True))
        .first()
    )
    if not primary_edu:
        primary_edu = EducationDetail(
            user_id=user.id,
            college_name=data.college_name.strip(),
            degree=data.degree.strip(),
            branch=data.branch.strip(),
            academic_year=data.academic_year,
            is_primary=True,
        )
        db.add(primary_edu)
    else:
        primary_edu.college_name = data.college_name.strip()
        primary_edu.degree = data.degree.strip()
        primary_edu.branch = data.branch.strip()
        primary_edu.academic_year = data.academic_year

    _sync_skills(db, user.id, data.skills)
    _sync_interests(db, user.id, data.career_interests)

    db.query(CareerGoal).filter(CareerGoal.user_id == user.id, CareerGoal.status == "active").update(
        {"status": "archived"}
    )
    primary_role = data.preferred_roles[0].strip() if data.preferred_roles else "Software Engineer"
    db.add(
        CareerGoal(
            user_id=user.id,
            target_role=primary_role,
            learning_goal=data.learning_goal.strip(),
            timeline_months=data.timeline_months,
            status="active",
        )
    )

    db.flush()
    _refresh_readiness(db, user)
    log_activity(db, user.id, "Onboarding", "Completed student onboarding", f"Target role: {primary_role}")
    db.commit()
    db.refresh(user)
    return build_full_profile(db, user)


def update_student_profile(db: Session, user: User, data: ProfileUpdateRequest) -> FullProfileOut:
    if data.full_name is not None:
        user.full_name = data.full_name.strip()

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if not profile:
        profile = StudentProfile(user_id=user.id)
        db.add(profile)

    if data.headline is not None:
        profile.headline = data.headline.strip() or None
    if data.bio is not None:
        profile.bio = data.bio.strip() or None
    if data.github_username is not None:
        profile.github_username = data.github_username.strip() or None
    if data.linkedin_url is not None:
        profile.linkedin_url = data.linkedin_url.strip() or None
    if data.portfolio_url is not None:
        profile.portfolio_url = data.portfolio_url.strip() or None
    if data.preferred_roles is not None:
        profile.preferred_roles = json.dumps([r.strip() for r in data.preferred_roles if r.strip()])

    if data.education is not None:
        primary_edu = (
            db.query(EducationDetail)
            .filter(EducationDetail.user_id == user.id, EducationDetail.is_primary.is_(True))
            .first()
        )
        if not primary_edu:
            primary_edu = EducationDetail(user_id=user.id, is_primary=True, **data.education.model_dump())
            db.add(primary_edu)
        else:
            primary_edu.college_name = data.education.college_name.strip()
            primary_edu.degree = data.education.degree.strip()
            primary_edu.branch = data.education.branch.strip()
            primary_edu.academic_year = data.education.academic_year
            primary_edu.graduation_year = data.education.graduation_year
            primary_edu.cgpa = data.education.cgpa

    if data.skills is not None:
        _sync_skills(db, user.id, data.skills)

    if data.career_interests is not None:
        _sync_interests(db, user.id, data.career_interests)

    if data.career_goal is not None:
        db.query(CareerGoal).filter(CareerGoal.user_id == user.id, CareerGoal.status == "active").update(
            {"status": "archived"}
        )
        db.add(
            CareerGoal(
                user_id=user.id,
                target_role=data.career_goal.target_role.strip(),
                learning_goal=data.career_goal.learning_goal.strip(),
                timeline_months=data.career_goal.timeline_months,
                status="active",
            )
        )

    db.flush()
    _refresh_readiness(db, user)
    log_activity(db, user.id, "Profile", "Updated student profile")
    db.commit()
    db.refresh(user)
    return build_full_profile(db, user)


def get_dashboard_summary(db: Session, user: User) -> DashboardSummaryOut:
    full_profile = build_full_profile(db, user)

    roadmap_ids = [r.id for r in db.query(Roadmap.id).filter(Roadmap.user_id == user.id).all()]
    roadmap_total = 0
    roadmap_completed = 0
    if roadmap_ids:
        roadmap_total = (
            db.query(RoadmapMilestone).filter(RoadmapMilestone.roadmap_id.in_(roadmap_ids)).count()
        )
        roadmap_completed = (
            db.query(RoadmapMilestone)
            .filter(RoadmapMilestone.roadmap_id.in_(roadmap_ids), RoadmapMilestone.status == "completed")
            .count()
        )

    projects_count = db.query(Project).filter(Project.user_id == user.id).count()
    saved_opp_count = (
        db.query(OpportunityApplication).filter(OpportunityApplication.user_id == user.id).count()
    )

    activities = (
        db.query(StudentActivity)
        .filter(StudentActivity.user_id == user.id)
        .order_by(StudentActivity.created_at.desc())
        .limit(10)
        .all()
    )

    stats = DashboardStats(
        readiness_score=full_profile.profile.readiness_score,
        skills_count=len(full_profile.skills),
        roadmap_completed=roadmap_completed,
        roadmap_total=roadmap_total,
        projects_count=projects_count,
        saved_opportunities_count=saved_opp_count,
    )

    return DashboardSummaryOut(
        profile=full_profile,
        stats=stats,
        recent_activity=[ActivityOut.model_validate(a) for a in activities],
    )
