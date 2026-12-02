from sqlalchemy.orm import Session

from app.models.entities import LearningResource, Opportunity


def seed_demo_catalog(db: Session) -> None:
    """
    Development-only catalog seeder for shared learning resources and sample opportunities.
    Strictly separated from real student records (marked is_demo=True).
    """
    if db.query(LearningResource).count() == 0:
        demo_resources = [
            LearningResource(
                title="Python for Data Science & AI Foundations",
                track="AI/ML",
                difficulty="Beginner",
                resource_type="Course",
                url="https://developers.google.com/machine-learning/crash-course",
                is_demo=True,
            ),
            LearningResource(
                title="Data Structures & Algorithms: Trees, Graphs & DP",
                track="DSA",
                difficulty="Intermediate",
                resource_type="Practice Track",
                url="https://neetcode.io/",
                is_demo=True,
            ),
            LearningResource(
                title="Full-Stack Web Engineering with TypeScript & Next.js",
                track="Web Development",
                difficulty="Intermediate",
                resource_type="Documentation",
                url="https://nextjs.org/docs",
                is_demo=True,
            ),
        ]
        db.add_all(demo_resources)

    if db.query(Opportunity).count() == 0:
        demo_opportunities = [
            Opportunity(
                title="Build with AI Student Hackathon (Sample)",
                organization="Google Developer Groups",
                opportunity_type="hackathon",
                location="Hybrid / Online",
                work_mode="Hybrid",
                experience_level="Student / All Years",
                required_skills="Python, TypeScript, Git",
                responsibilities="Collaborate in teams of 2-4 to build an AI-enabled prototype.",
                eligibility_summary="Open to undergraduate engineering students across all years.",
                source_url="https://developers.google.com/community/gdg",
                is_demo=True,
            ),
            Opportunity(
                title="Summer Software Engineering Intern (Sample)",
                organization="Demo Cloud Labs",
                opportunity_type="internship",
                location="Bengaluru",
                work_mode="Hybrid",
                experience_level="2nd & 3rd Year Student",
                required_skills="Python, DSA, SQL, Git",
                responsibilities="Build backend REST endpoints, write unit tests, and collaborate in agile sprints.",
                eligibility_summary="2nd & 3rd year CS/IT students with Python or TypeScript projects.",
                source_url=None,
                is_demo=True,
            ),
            Opportunity(
                title="AI/ML Research & Engineering Intern (Sample)",
                organization="Demo AI Studio",
                opportunity_type="internship",
                location="Remote",
                work_mode="Remote",
                experience_level="2nd–4th Year Student",
                required_skills="Python, NumPy, Pandas, Scikit-learn",
                responsibilities="Clean datasets, train baseline ML models, and evaluate prediction metrics.",
                eligibility_summary="Students with Python data fundamentals and 1+ ML project.",
                source_url=None,
                is_demo=True,
            ),
            Opportunity(
                title="Junior Full-Stack Developer (Sample)",
                organization="Demo FinTech Systems",
                opportunity_type="job",
                location="Hyderabad",
                work_mode="On-site",
                experience_level="Final Year / New Grad",
                required_skills="TypeScript, React, Next.js, SQL",
                responsibilities="Develop responsive React/Next.js interfaces and maintain relational APIs.",
                eligibility_summary="Final-year engineering students or recent graduates.",
                source_url=None,
                is_demo=True,
            ),
        ]
        db.add_all(demo_opportunities)

    db.commit()
