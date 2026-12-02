import re
import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import (
    CareerGoal,
    CareerInterest,
    LearningProgress,
    Project,
    ProjectSkill,
    Skill,
    StudentSkill,
    User,
)
from app.schemas.task2 import (
    GitHubRepoInfoOut,
    ProjectCreate,
    ProjectOut,
    ProjectRecommendationOut,
    ProjectUpdate,
)
from app.services.profile_service import log_activity

router = APIRouter(prefix="/api/v1/projects", tags=["Build & Showcase"])

PROJECT_CATALOG = [
    {
        "title": "Student Expense & Budget Analyzer",
        "description": "Parse CSV bank/expense logs, categorize spending, and plot monthly trends.",
        "difficulty": "Beginner",
        "required_skills": ["Python", "Pandas", "Data Visualization"],
        "expected_outcome": "Clean GitHub repository with exploratory notebook and CLI/web summary.",
        "domains": ["ai", "data", "python"],
    },
    {
        "title": "AI/ML Resume & Skill Matcher",
        "description": "Compare job descriptions against student skill lists using TF-IDF / keyword scoring.",
        "difficulty": "Intermediate",
        "required_skills": ["Python", "Scikit-learn", "FastAPI"],
        "expected_outcome": "Interactive web tool demonstrating practical NLP & API engineering.",
        "domains": ["ai", "ml", "backend", "python"],
    },
    {
        "title": "Campus Hackathon & Event Directory",
        "description": "Full-stack searchable portal for college tech events, teams, and deadlines.",
        "difficulty": "Intermediate",
        "required_skills": ["TypeScript", "React", "Next.js", "SQL"],
        "expected_outcome": "Responsive deployed web app with authentication and relational DB.",
        "domains": ["web", "full-stack", "frontend"],
    },
    {
        "title": "DSA Algorithm Visualizer & Tracker",
        "description": "Interactive step-by-step visualizer for Linked Lists, Trees, and Graph traversals.",
        "difficulty": "Intermediate",
        "required_skills": ["C", "Python", "DSA"],
        "expected_outcome": "Educational showcase proving strong core CS & data structures mastery.",
        "domains": ["dsa", "competitive", "software"],
    },
]


def _serialize_project(project: Project) -> ProjectOut:
    techs = [ps.skill.name for ps in project.project_skills if ps.skill is not None]
    return ProjectOut(
        id=project.id,
        title=project.title,
        description=project.description,
        difficulty=project.difficulty,
        technologies=techs,
        github_url=project.github_url,
        live_url=project.live_url,
        status=project.status,
        start_date=project.start_date,
        completion_date=project.completion_date,
        is_public=project.is_public,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def _sync_project_skills(db: Session, project_id: int, technologies: list[str]) -> None:
    db.query(ProjectSkill).filter(ProjectSkill.project_id == project_id).delete()
    seen: set[str] = set()
    for raw in technologies:
        clean = raw.strip()
        if not clean or clean.lower() in seen:
            continue
        seen.add(clean.lower())
        skill = db.query(Skill).filter(Skill.name.ilike(clean)).first()
        if not skill:
            skill = Skill(name=clean, category="Technical")
            db.add(skill)
            db.flush()
        db.add(ProjectSkill(project_id=project_id, skill_id=skill.id))


@router.get("/recommendations", response_model=list[ProjectRecommendationOut])
def recommend_projects(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    student_skills = {
        ss.skill.name.lower(): ss.skill.name
        for ss in db.query(StudentSkill)
        .options(joinedload(StudentSkill.skill))
        .filter(StudentSkill.user_id == current_user.id)
        .all()
        if ss.skill is not None
    }
    interests = [
        ci.interest_area.lower()
        for ci in db.query(CareerInterest).filter(CareerInterest.user_id == current_user.id).all()
    ]
    learning_topics = [
        lp.topic.lower()
        for lp in db.query(LearningProgress).filter(LearningProgress.user_id == current_user.id).all()
    ]
    active_goal = (
        db.query(CareerGoal)
        .filter(CareerGoal.user_id == current_user.id, CareerGoal.status == "active")
        .first()
    )
    goal_text = active_goal.target_role.lower() if active_goal else ""
    combined_context = " ".join(interests + learning_topics + [goal_text])

    scored: list[tuple[int, ProjectRecommendationOut]] = []
    for item in PROJECT_CATALOG:
        matched = [s for s in item["required_skills"] if s.lower() in student_skills]
        domain_hit = any(d in combined_context for d in item["domains"])
        score = len(matched) * 2 + (3 if domain_hit else 0)

        reasons: list[str] = []
        if matched:
            reasons.append(f"Builds directly on your existing skills ({', '.join(matched)})")
        if domain_hit and active_goal:
            reasons.append(f"aligns with your target role ({active_goal.target_role})")
        elif domain_hit:
            reasons.append("matches your saved career interests")
        if not reasons:
            reasons.append("Provides a practical portfolio foundation to expand your technical stack")

        scored.append(
            (
                score,
                ProjectRecommendationOut(
                    title=item["title"],
                    description=item["description"],
                    difficulty=item["difficulty"],
                    required_skills=item["required_skills"],
                    expected_outcome=item["expected_outcome"],
                    why_suitable="; ".join(reasons).capitalize() + ".",
                ),
            )
        )

    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [pair[1] for pair in scored]


@router.get("/github-repo", response_model=GitHubRepoInfoOut)
def fetch_github_repo_info(
    url: str = Query(min_length=15, max_length=500),
    _current_user: User = Depends(get_current_user),
):
    match = re.match(r"^https?://(?:www\.)?github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+?)(?:\.git|/.*)?$", url.strip())
    if not match:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please provide a valid public GitHub repository URL (https://github.com/owner/repo).",
        )
    owner, repo = match.group(1), match.group(2)

    try:
        resp = httpx.get(
            f"https://api.github.com/repos/{owner}/{repo}",
            headers={"User-Agent": "CareerOS-App", "Accept": "application/vnd.github+json"},
            timeout=5.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            return GitHubRepoInfoOut(
                available=True,
                full_name=data.get("full_name"),
                description=data.get("description"),
                stars=data.get("stargazers_count"),
                language=data.get("language"),
                html_url=data.get("html_url"),
                message="Public repository metadata retrieved from GitHub API.",
            )
        if resp.status_code == 404:
            return GitHubRepoInfoOut(
                available=False,
                message="Repository not found or is private on GitHub.",
            )
        return GitHubRepoInfoOut(
            available=False,
            message=f"GitHub API returned status {resp.status_code}. Repository link saved without live metadata.",
        )
    except httpx.HTTPError:
        return GitHubRepoInfoOut(
            available=False,
            message="GitHub API is currently unreachable from this environment. Your repository link is still saved.",
        )


@router.get("", response_model=list[ProjectOut])
def list_projects(
    public_only: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Project)
        .options(selectinload(Project.project_skills).joinedload(ProjectSkill.skill))
        .filter(Project.user_id == current_user.id)
    )
    if public_only:
        query = query.filter(Project.is_public.is_(True), Project.status == "completed")
    rows = query.order_by(Project.updated_at.desc()).all()
    return [_serialize_project(p) for p in rows]


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = Project(
        user_id=current_user.id,
        title=payload.title.strip(),
        description=payload.description.strip() if payload.description else None,
        difficulty=payload.difficulty,
        github_url=payload.github_url,
        live_url=payload.live_url,
        status=payload.status,
        start_date=payload.start_date,
        completion_date=payload.completion_date,
        is_public=payload.is_public,
    )
    db.add(project)
    db.flush()
    _sync_project_skills(db, project.id, payload.technologies)
    log_activity(db, current_user.id, "Build", f"Created project: {project.title}")
    db.commit()
    db.refresh(project)
    return _serialize_project(project)


@router.patch("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    if payload.title is not None:
        project.title = payload.title.strip()
    if payload.description is not None:
        project.description = payload.description.strip() or None
    if payload.difficulty is not None:
        project.difficulty = payload.difficulty
    if payload.github_url is not None:
        project.github_url = payload.github_url
    if payload.live_url is not None:
        project.live_url = payload.live_url
    if payload.status is not None:
        project.status = payload.status
    if payload.start_date is not None:
        project.start_date = payload.start_date or None
    if payload.completion_date is not None:
        project.completion_date = payload.completion_date or None
    if payload.is_public is not None:
        project.is_public = payload.is_public
    if payload.technologies is not None:
        _sync_project_skills(db, project.id, payload.technologies)

    log_activity(db, current_user.id, "Build", f"Updated project: {project.title}")
    db.commit()
    db.refresh(project)
    return _serialize_project(project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    db.delete(project)
    db.commit()
