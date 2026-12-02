import io
import json
import os
import re
import uuid
from pathlib import Path

import httpx
from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status
from fastapi.responses import FileResponse
from pypdf import PdfReader
from sqlalchemy.orm import Session, selectinload

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import (
    CareerGoal,
    Project,
    Resume,
    ResumeAnalysis,
    StudentProfile,
    StudentSkill,
    User,
)
from app.schemas.task2 import (
    LinkedInGuidanceOut,
    LinkedInUpdateRequest,
    ResumeAnalysisResult,
    ResumeOut,
)
from app.services.matching_service import find_role_entry
from app.services.profile_service import _refresh_readiness, log_activity

router = APIRouter(prefix="/api/v1/identity", tags=["Professional Identity"])

UPLOAD_ROOT = Path(__file__).resolve().parents[2] / "uploads"
ALLOWED_EXTENSIONS = {".pdf", ".txt", ".md"}
MAX_FILE_BYTES = 2 * 1024 * 1024  # 2 MB


def _extract_text_from_bytes(ext: str, raw_bytes: bytes) -> str:
    if ext in {".txt", ".md"}:
        return raw_bytes.decode("utf-8", errors="ignore").strip()
    if ext == ".pdf":
        try:
            reader = PdfReader(io.BytesIO(raw_bytes))
            pages_text = [page.extract_text() or "" for page in reader.pages]
            return "\n".join(pages_text).strip()
        except Exception:
            return ""
    return ""


def _serialize_resume(resume: Resume) -> ResumeOut:
    latest: ResumeAnalysisResult | None = None
    if resume.analyses:
        newest = sorted(resume.analyses, key=lambda a: a.created_at, reverse=True)[0]
        try:
            latest = ResumeAnalysisResult(**json.loads(newest.analysis_json))
        except Exception:
            latest = None
    return ResumeOut(
        id=resume.id,
        title=resume.title,
        file_name=resume.file_name,
        content_type=resume.content_type,
        file_size=resume.file_size,
        is_primary=resume.is_primary,
        created_at=resume.created_at,
        latest_analysis=latest,
    )


@router.get("/resumes", response_model=list[ResumeOut])
def list_resumes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ResumeOut]:
    rows = (
        db.query(Resume)
        .options(selectinload(Resume.analyses))
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.created_at.desc())
        .all()
    )
    return [_serialize_resume(r) for r in rows]


@router.post("/resumes/upload", response_model=ResumeOut, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    title: str = Form(default="Primary Resume"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    original_name = Path(file.filename or "resume.pdf").name
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Please upload a .pdf, .txt, or .md resume.",
        )

    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(raw_bytes) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File size exceeds the 2 MB limit.",
        )
    if ext == ".pdf" and not raw_bytes.lstrip().startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid PDF file content. Please upload a genuine PDF document.",
        )
    if ext in {".txt", ".md"} and b"\x00" in raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Binary content is not allowed in text or markdown resumes.",
        )

    safe_stem = re.sub(r"[^A-Za-z0-9_.-]", "_", Path(original_name).stem)[:60] or "resume"
    stored_filename = f"{uuid.uuid4().hex}_{safe_stem}{ext}"
    settings = get_settings()

    if settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY:
        bucket = settings.SUPABASE_RESUME_BUCKET
        object_key = f"{current_user.id}/{stored_filename}"
        upload_url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{bucket}/{object_key}"
        try:
            resp = httpx.post(
                upload_url,
                headers={
                    "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                    "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                    "Content-Type": file.content_type or "application/octet-stream",
                    "x-upsert": "true",
                },
                content=raw_bytes,
                timeout=15.0,
            )
            if resp.status_code not in {200, 201}:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Failed to store resume in cloud storage.",
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Cloud storage is temporarily unreachable.",
            ) from exc
        storage_location = f"supabase://{bucket}/{object_key}"
    else:
        user_dir = (UPLOAD_ROOT / str(current_user.id)).resolve()
        user_dir.mkdir(parents=True, exist_ok=True)
        dest_path = (user_dir / stored_filename).resolve()
        if not str(dest_path).startswith(str(UPLOAD_ROOT.resolve())):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid file path.")
        dest_path.write_bytes(raw_bytes)
        storage_location = str(dest_path)

    extracted = _extract_text_from_bytes(ext, raw_bytes)

    resume = Resume(
        user_id=current_user.id,
        title=title.strip()[:150] or "Primary Resume",
        file_name=original_name[:255],
        content_type=file.content_type or "application/octet-stream",
        file_size=len(raw_bytes),
        storage_path=storage_location,
        extracted_text=extracted,
        is_primary=True,
    )
    db.add(resume)
    log_activity(db, current_user.id, "Identity", f"Uploaded resume: {original_name}")
    db.commit()
    db.refresh(resume)
    return _serialize_resume(resume)


@router.get("/resumes/{resume_id}/download")
def download_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume or not resume.storage_path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    if resume.storage_path.startswith("supabase://"):
        settings = get_settings()
        if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Cloud storage credentials are not configured.",
            )
        bucket_and_key = resume.storage_path.removeprefix("supabase://")
        dl_url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{bucket_and_key}"
        try:
            resp = httpx.get(
                dl_url,
                headers={
                    "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                    "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                },
                timeout=15.0,
            )
            if resp.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Stored resume file not found in cloud storage.",
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Cloud storage is temporarily unreachable.",
            ) from exc

        safe_download_name = Path(resume.file_name or "resume.pdf").name
        return Response(
            content=resp.content,
            media_type=resume.content_type or "application/octet-stream",
            headers={"Content-Disposition": f'attachment; filename="{safe_download_name}"'},
        )

    file_path = Path(resume.storage_path).resolve()
    if not file_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored resume file not found.")

    return FileResponse(
        path=str(file_path),
        media_type=resume.content_type or "application/octet-stream",
        filename=resume.file_name or "resume.pdf",
    )


@router.delete("/resumes/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    if resume.storage_path and resume.storage_path.startswith("supabase://"):
        settings = get_settings()
        if settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY:
            bucket_and_key = resume.storage_path.removeprefix("supabase://")
            del_url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{bucket_and_key}"
            try:
                httpx.delete(
                    del_url,
                    headers={
                        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                    },
                    timeout=10.0,
                )
            except httpx.HTTPError:
                pass
    elif resume.storage_path and os.path.exists(resume.storage_path):
        try:
            os.remove(resume.storage_path)
        except OSError:
            pass

    db.delete(resume)
    db.commit()


@router.post("/resumes/{resume_id}/analyze", response_model=ResumeAnalysisResult)
def analyze_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    text = (resume.extracted_text or "").strip()
    lowered = text.lower()

    detected_sections = {
        "education": any(k in lowered for k in ["education", "b.tech", "b.e.", "university", "college", "cgpa"]),
        "skills": any(k in lowered for k in ["skills", "technologies", "languages", "python", "java", "c++"]),
        "projects": any(k in lowered for k in ["project", "github", "built", "developed"]),
        "experience": any(k in lowered for k in ["experience", "intern", "internship", "work"]),
    }

    active_goal = (
        db.query(CareerGoal)
        .filter(CareerGoal.user_id == current_user.id, CareerGoal.status == "active")
        .first()
    )
    target_role = active_goal.target_role if active_goal else None

    role_entry = find_role_entry(target_role)
    matched_role_skills = [s for s in role_entry["required_skills"] if s.lower() in lowered]
    missing_role_skills = [s for s in role_entry["required_skills"] if s.lower() not in lowered]

    missing_info: list[str] = []
    if not text:
        missing_info.append("Could not extract readable text from this file (it may be a scanned image PDF).")
    for sec, present in detected_sections.items():
        if not present:
            missing_info.append(f"No clear '{sec.title()}' section detected.")
    if "github.com" not in lowered:
        missing_info.append("No GitHub profile or repository link found in resume text.")

    suggestions: list[str] = []
    if missing_role_skills:
        suggestions.append(
            f"If you have practiced them, highlight {', '.join(missing_role_skills[:4])} for your target role ({target_role or role_entry['role']})."
        )
    if not detected_sections["projects"]:
        suggestions.append("Add 2–3 concrete technical projects with tech stack and measurable outcomes.")
    if not re.search(r"\d+%|\d+\+|\d+x", text):
        suggestions.append("Quantify impact in your project bullets where accurate (e.g., latency, accuracy, or users).")
    if not suggestions:
        suggestions.append("Core resume sections are well represented. Tailor keywords to each internship description.")

    bullet_rewrites = [
        "Start project bullets with strong action verbs: 'Built', 'Engineered', 'Automated', or 'Evaluated' instead of 'Worked on'.",
        "Use the Action + Technology + Outcome pattern (e.g., 'Built a REST API with FastAPI and SQLite to track 50+ student milestones').",
    ]

    result = ResumeAnalysisResult(
        detected_sections=detected_sections,
        matched_role_skills=matched_role_skills,
        missing_role_skills=missing_role_skills,
        missing_information=missing_info,
        improvement_suggestions=suggestions,
        bullet_rewrites=bullet_rewrites,
        target_role=target_role or role_entry["role"],
        analysis_mode="deterministic_fallback",
    )

    db.add(
        ResumeAnalysis(
            resume_id=resume.id,
            user_id=current_user.id,
            target_role=result.target_role,
            analysis_json=result.model_dump_json(),
            analysis_mode="deterministic_fallback",
        )
    )
    log_activity(db, current_user.id, "Identity", f"Analyzed resume: {resume.title}")
    db.commit()
    return result


@router.get("/linkedin", response_model=LinkedInGuidanceOut)
def get_linkedin_guidance(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    skills_count = db.query(StudentSkill).filter(StudentSkill.user_id == current_user.id).count()
    projects_count = db.query(Project).filter(Project.user_id == current_user.id).count()

    suggestions: list[str] = []
    if not profile or not profile.linkedin_url:
        suggestions.append("Add your public LinkedIn profile URL (linkedin.com/in/...) so recruiters can reach you.")
    if not profile or not profile.headline:
        suggestions.append("Set a clear headline mentioning your degree, branch, and target role.")
    if skills_count < 3:
        suggestions.append("Add at least 3–5 core technical skills to align your LinkedIn Skills section with your profile.")
    if projects_count == 0:
        suggestions.append("Publish at least 1 completed project in Build & Showcase to feature on your LinkedIn Featured section.")
    if not suggestions:
        suggestions.append("Your LinkedIn essentials look aligned with your CareerOS profile. Keep posting project demos.")

    return LinkedInGuidanceOut(
        linkedin_url=profile.linkedin_url if profile else None,
        headline=profile.headline if profile else None,
        suggestions=suggestions,
        note="Suggestions are generated strictly from the information you supplied in CareerOS. Private LinkedIn data is never accessed.",
    )


@router.put("/linkedin", response_model=LinkedInGuidanceOut)
def update_linkedin(
    payload: LinkedInUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=current_user.id)
        db.add(profile)
    profile.linkedin_url = payload.linkedin_url
    if payload.headline is not None:
        profile.headline = payload.headline.strip() or profile.headline

    db.flush()
    _refresh_readiness(db, current_user)
    log_activity(db, current_user.id, "Identity", "Updated LinkedIn profile URL")
    db.commit()
    return get_linkedin_guidance(current_user, db)
