from datetime import datetime
from pydantic import BaseModel, Field, field_validator


def _validate_optional_url(v: str | None, require_github: bool = False) -> str | None:
    if v is None:
        return None
    clean = v.strip()
    if not clean:
        return None
    if not (clean.startswith("https://") or clean.startswith("http://")):
        raise ValueError("URL must start with https:// or http://")
    if require_github:
        lowered = clean.lower()
        if "github.com/" not in lowered:
            raise ValueError("GitHub URL must point to github.com/username or github.com/owner/repo")
    return clean


# --- Build & Showcase ---
class ProjectRecommendationOut(BaseModel):
    title: str
    description: str
    difficulty: str
    required_skills: list[str]
    expected_outcome: str
    why_suitable: str


class ProjectCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    difficulty: str = Field(default="Intermediate", pattern="^(Beginner|Intermediate|Advanced)$")
    technologies: list[str] = Field(default_factory=list, max_length=20)
    github_url: str | None = Field(default=None, max_length=500)
    live_url: str | None = Field(default=None, max_length=500)
    status: str = Field(default="planned", pattern="^(planned|in_progress|completed)$")
    start_date: str | None = Field(default=None, max_length=30)
    completion_date: str | None = Field(default=None, max_length=30)
    is_public: bool = True

    @field_validator("github_url")
    @classmethod
    def check_github_url(cls, v: str | None) -> str | None:
        return _validate_optional_url(v, require_github=True)

    @field_validator("live_url")
    @classmethod
    def check_live_url(cls, v: str | None) -> str | None:
        return _validate_optional_url(v, require_github=False)


class ProjectUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    difficulty: str | None = Field(default=None, pattern="^(Beginner|Intermediate|Advanced)$")
    technologies: list[str] | None = Field(default=None, max_length=20)
    github_url: str | None = Field(default=None, max_length=500)
    live_url: str | None = Field(default=None, max_length=500)
    status: str | None = Field(default=None, pattern="^(planned|in_progress|completed)$")
    start_date: str | None = Field(default=None, max_length=30)
    completion_date: str | None = Field(default=None, max_length=30)
    is_public: bool | None = None

    @field_validator("github_url")
    @classmethod
    def check_github_url(cls, v: str | None) -> str | None:
        return _validate_optional_url(v, require_github=True)

    @field_validator("live_url")
    @classmethod
    def check_live_url(cls, v: str | None) -> str | None:
        return _validate_optional_url(v, require_github=False)


class ProjectOut(BaseModel):
    id: int
    title: str
    description: str | None = None
    difficulty: str
    technologies: list[str]
    github_url: str | None = None
    live_url: str | None = None
    status: str
    start_date: str | None = None
    completion_date: str | None = None
    is_public: bool
    created_at: datetime
    updated_at: datetime


class GitHubRepoInfoOut(BaseModel):
    available: bool
    full_name: str | None = None
    description: str | None = None
    stars: int | None = None
    language: str | None = None
    html_url: str | None = None
    message: str


# --- Professional Identity ---
class ResumeAnalysisResult(BaseModel):
    detected_sections: dict[str, bool]
    matched_role_skills: list[str]
    missing_role_skills: list[str]
    missing_information: list[str]
    improvement_suggestions: list[str]
    bullet_rewrites: list[str]
    target_role: str | None = None
    analysis_mode: str


class ResumeOut(BaseModel):
    id: int
    title: str
    file_name: str | None = None
    content_type: str | None = None
    file_size: int
    is_primary: bool
    created_at: datetime
    latest_analysis: ResumeAnalysisResult | None = None


class LinkedInUpdateRequest(BaseModel):
    linkedin_url: str = Field(min_length=10, max_length=255)
    headline: str | None = Field(default=None, max_length=200)

    @field_validator("linkedin_url")
    @classmethod
    def check_linkedin_url(cls, v: str) -> str:
        clean = v.strip()
        lowered = clean.lower()
        if not (lowered.startswith("https://") or lowered.startswith("http://")):
            raise ValueError("LinkedIn URL must start with https://")
        if "linkedin.com/in/" not in lowered:
            raise ValueError("LinkedIn URL must be a profile link (e.g., https://linkedin.com/in/your-name)")
        return clean


class LinkedInGuidanceOut(BaseModel):
    linkedin_url: str | None = None
    headline: str | None = None
    suggestions: list[str]
    note: str
