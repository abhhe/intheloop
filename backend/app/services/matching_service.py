"""Shared deterministic role-skill matching helpers for Discover, Roadmap, Identity, Jobs, and AI."""

ROLE_COMPETENCY_CATALOG: list[dict] = [
    {
        "role": "AI/ML Engineer",
        "category": "AI / Machine Learning",
        "required_skills": ["Python", "NumPy", "Pandas", "Linear Algebra", "Scikit-learn", "DSA"],
    },
    {
        "role": "Software Engineer",
        "category": "Software Engineering",
        "required_skills": ["Python", "C", "DSA", "SQL", "Git", "System Design"],
    },
    {
        "role": "Full-Stack Developer",
        "category": "Full-Stack Web Development",
        "required_skills": ["TypeScript", "React", "Next.js", "SQL", "REST APIs", "Git"],
    },
    {
        "role": "Backend Engineer",
        "category": "Backend & Cloud Systems",
        "required_skills": ["Python", "FastAPI", "SQL", "Docker", "REST APIs", "Git"],
    },
    {
        "role": "Data Scientist",
        "category": "Data Science & Analytics",
        "required_skills": ["Python", "SQL", "Pandas", "Statistics", "Data Visualization"],
    },
]


def find_role_entry(target_role: str | None) -> dict:
    """Return the matching competency catalog entry or default to the first role."""
    if target_role:
        lowered = target_role.strip().lower()
        for entry in ROLE_COMPETENCY_CATALOG:
            if entry["role"].lower() == lowered:
                return entry
    return ROLE_COMPETENCY_CATALOG[0]


def compute_skill_match(
    required_skills: list[str],
    student_skill_lower: set[str],
    extra_text: str = "",
) -> tuple[list[str], list[str], int]:
    """Compute matched skills, missing skills, and match percentage deterministically."""
    matched = [
        s
        for s in required_skills
        if s.lower() in student_skill_lower or (extra_text and s.lower() in extra_text)
    ]
    missing = [s for s in required_skills if s not in matched]
    match_pct = round((len(matched) / len(required_skills)) * 100) if required_skills else 0
    return matched, missing, match_pct
