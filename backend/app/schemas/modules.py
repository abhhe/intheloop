from datetime import datetime
from pydantic import BaseModel, Field


# --- Discover ---
class RoleMatchOut(BaseModel):
    role: str
    category: str
    required_skills: list[str]
    matched_skills: list[str]
    missing_skills: list[str]
    match_pct: int
    interest_aligned: bool


class DiscoverAnalysisOut(BaseModel):
    student_skills: list[str]
    career_interests: list[str]
    active_target_role: str | None = None
    roles: list[RoleMatchOut]
    note: str


# --- Roadmap ---
class MilestoneCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    phase_type: str = Field(default="weekly", pattern="^(weekly|monthly)$")


class MilestoneUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    phase_type: str | None = Field(default=None, pattern="^(weekly|monthly)$")
    status: str | None = Field(default=None, pattern="^(pending|in_progress|completed)$")


class RoadmapMilestoneOut(BaseModel):
    id: int
    roadmap_id: int
    title: str
    description: str | None = None
    phase_type: str
    status: str
    order_index: int
    due_date: datetime | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class RoadmapCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    target_role: str = Field(min_length=2, max_length=150)
    seed_from_skill_gaps: bool = True


class RoadmapOut(BaseModel):
    id: int
    title: str
    target_role: str
    status: str
    completed_count: int
    total_count: int
    progress_pct: int
    milestones: list[RoadmapMilestoneOut]


# --- Learn & Upskill ---
class LearningResourceOut(BaseModel):
    id: int
    title: str
    track: str
    difficulty: str
    resource_type: str
    url: str | None = None
    is_demo: bool

    model_config = {"from_attributes": True}


class LearningProgressCreate(BaseModel):
    resource_id: int | None = None
    topic: str = Field(min_length=2, max_length=150)
    track: str = Field(min_length=2, max_length=80)
    status: str = Field(default="in_progress", pattern="^(not_started|in_progress|completed)$")
    progress_pct: int = Field(default=25, ge=0, le=100)


class LearningProgressUpdate(BaseModel):
    status: str | None = Field(default=None, pattern="^(not_started|in_progress|completed)$")
    progress_pct: int | None = Field(default=None, ge=0, le=100)


class LearningProgressOut(BaseModel):
    id: int
    resource_id: int | None = None
    topic: str
    track: str
    status: str
    progress_pct: int
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Opportunities ---
class OpportunityOut(BaseModel):
    id: int
    title: str
    organization: str
    opportunity_type: str
    location: str
    eligibility_summary: str | None = None
    source_url: str | None = None
    deadline: datetime | None = None
    is_demo: bool
    application_status: str | None = None
    application_notes: str | None = None


class OpportunityStatusUpdate(BaseModel):
    status: str = Field(pattern="^(saved|applied|assessment|interview|offer|rejected)$")
    notes: str | None = Field(default=None, max_length=1000)


class OpportunityApplicationOut(BaseModel):
    id: int
    opportunity_id: int
    status: str
    notes: str | None = None
    updated_at: datetime

    model_config = {"from_attributes": True}
