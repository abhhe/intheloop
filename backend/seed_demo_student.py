"""
Safe, idempotent demo student seeder for hackathon live demonstrations.
Creates 'demo.student@careeros.edu' only if it does not already exist.
Never overwrites or deletes existing user accounts.
"""
import json
from app.core.database import Base, SessionLocal, engine, ensure_schema_updates
from app.core.security import hash_password
from app.models.entities import (
    CareerGoal,
    CareerInterest,
    EducationDetail,
    LearningProgress,
    Opportunity,
    OpportunityApplication,
    Project,
    ProjectSkill,
    Roadmap,
    RoadmapMilestone,
    Skill,
    StudentActivity,
    StudentProfile,
    StudentSkill,
    User,
)
from app.services.seed_service import seed_demo_catalog


def seed_demo_student() -> None:
    Base.metadata.create_all(bind=engine)
    ensure_schema_updates()
    db = SessionLocal()
    try:
        seed_demo_catalog(db)

        demo_email = "demo.student@careeros.edu"
        existing = db.query(User).filter(User.email == demo_email).first()
        if existing:
            print(f"Demo account '{demo_email}' already exists (skipping without overwriting).")
            return

        user = User(
            email=demo_email,
            full_name="Rohan Kulkarni",
            password_hash=hash_password("DemoStudent2026!"),
            is_active=True,
            onboarding_completed=True,
        )
        db.add(user)
        db.flush()

        db.add(
            StudentProfile(
                user_id=user.id,
                headline="2nd Year CSE • Python, C & Aspiring AI/ML Engineer",
                bio="Undergraduate Computer Science student building strong DSA and applied Machine Learning foundations.",
                github_username="rohan-demo-dev",
                linkedin_url="https://linkedin.com/in/rohan-kulkarni-demo",
                preferred_roles=json.dumps(["AI/ML Engineer", "Software Engineer"]),
                readiness_score=85,
            )
        )
        db.add(
            EducationDetail(
                user_id=user.id,
                college_name="Demo Institute of Technology",
                degree="B.Tech",
                branch="Computer Science & Engineering",
                academic_year=2,
                graduation_year=2028,
                is_primary=True,
            )
        )

        # Skills
        for name, cat, prof, lvl in [
            ("Python", "Language", "Intermediate", 3),
            ("C", "Language", "Intermediate", 3),
            ("DSA", "Core CS", "Beginner", 2),
            ("Git", "Tools", "Intermediate", 3),
        ]:
            skill = db.query(Skill).filter(Skill.name.ilike(name)).first()
            if not skill:
                skill = Skill(name=name, category=cat)
                db.add(skill)
                db.flush()
            db.add(
                StudentSkill(
                    user_id=user.id,
                    skill_id=skill.id,
                    proficiency=prof,
                    proficiency_level=lvl,
                    verified_source="self",
                )
            )

        # Interests & Goal
        db.add(CareerInterest(user_id=user.id, interest_area="AI / Machine Learning", priority=1))
        db.add(CareerInterest(user_id=user.id, interest_area="Backend & Cloud Systems", priority=2))
        db.add(
            CareerGoal(
                user_id=user.id,
                target_role="AI/ML Engineer",
                learning_goal="Master NumPy & Pandas, complete Trees/Graphs in DSA, and ship 2 ML projects.",
                timeline_months=6,
                status="active",
            )
        )

        # Roadmap
        rm = Roadmap(
            user_id=user.id,
            title="AI/ML Engineer Preparation Roadmap",
            target_role="AI/ML Engineer",
            status="active",
        )
        db.add(rm)
        db.flush()
        db.add_all(
            [
                RoadmapMilestone(
                    roadmap_id=rm.id,
                    title="Complete DSA Linked Lists & Stacks practice",
                    phase_type="weekly",
                    status="completed",
                    order_index=0,
                ),
                RoadmapMilestone(
                    roadmap_id=rm.id,
                    title="Learn NumPy arrays & Pandas DataFrames",
                    phase_type="weekly",
                    status="in_progress",
                    order_index=1,
                ),
                RoadmapMilestone(
                    roadmap_id=rm.id,
                    title="Build a Scikit-learn classification project",
                    phase_type="monthly",
                    status="pending",
                    order_index=2,
                ),
            ]
        )

        # Learning Progress
        db.add(
            LearningProgress(
                user_id=user.id,
                topic="DSA: Linked Lists (Completed)",
                track="DSA",
                status="completed",
                progress_pct=100,
            )
        )

        # Project
        proj = Project(
            user_id=user.id,
            title="Student Expense & Budget Analyzer (Sample)",
            description="CLI tool in Python analyzing monthly CSV expenses with summary statistics.",
            difficulty="Beginner",
            github_url="https://github.com/rohan-demo-dev/expense-analyzer",
            status="completed",
            start_date="2026-10-05",
            completion_date="2026-11-01",
            is_public=True,
        )
        db.add(proj)
        db.flush()
        py_skill = db.query(Skill).filter(Skill.name.ilike("Python")).first()
        if py_skill:
            db.add(ProjectSkill(project_id=proj.id, skill_id=py_skill.id))

        # Tracked Opportunity
        first_intern = (
            db.query(Opportunity).filter(Opportunity.opportunity_type == "internship").first()
        )
        if first_intern:
            db.add(
                OpportunityApplication(
                    user_id=user.id,
                    opportunity_id=first_intern.id,
                    status="saved",
                    notes="Review NumPy & Pandas before applying.",
                )
            )

        db.add(
            StudentActivity(
                user_id=user.id,
                module_name="Demo Setup",
                action="Initialized demo student workspace",
                details="2nd Year CSE • AI/ML Track",
            )
        )
        db.commit()
        print(f"Created demo student '{demo_email}' successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_demo_student()
