from datetime import datetime
from pydantic import BaseModel, Field, field_validator


class JobListingOut(BaseModel):
    id: int
    title: str
    organization: str
    opportunity_type: str
    location: str
    work_mode: str
    experience_level: str
    required_skills: list[str]
    responsibilities: str | None = None
    eligibility_summary: str | None = None
    source_url: str | None = None
    deadline: datetime | None = None
    is_demo: bool
    match_score: int
    matched_skills: list[str]
    missing_skills: list[str]
    match_explanation: str
    suggested_resources: list[str]
    application_id: int | None = None
    application_status: str | None = None


class JobApplicationCreate(BaseModel):
    opportunity_id: int | None = None
    custom_company: str | None = Field(default=None, min_length=2, max_length=150)
    custom_role: str | None = Field(default=None, min_length=2, max_length=200)
    custom_location: str | None = Field(default=None, max_length=120)
    external_url: str | None = Field(default=None, max_length=500)
    status: str = Field(default="saved", pattern="^(saved|applied|assessment|interview|offer|rejected)$")
    applied_at: str | None = Field(default=None, max_length=30)
    follow_up_date: str | None = Field(default=None, max_length=30)
    notes: str | None = Field(default=None, max_length=1500)

    @field_validator("external_url")
    @classmethod
    def check_external_url(cls, v: str | None) -> str | None:
        if v is None:
            return None
        clean = v.strip()
        if not clean:
            return None
        if not (clean.startswith("https://") or clean.startswith("http://")):
            raise ValueError("External application URL must start with https:// or http://")
        return clean


class JobApplicationUpdate(BaseModel):
    status: str | None = Field(default=None, pattern="^(saved|applied|assessment|interview|offer|rejected)$")
    applied_at: str | None = Field(default=None, max_length=30)
    follow_up_date: str | None = Field(default=None, max_length=30)
    notes: str | None = Field(default=None, max_length=1500)


class JobApplicationOut(BaseModel):
    id: int
    opportunity_id: int | None = None
    company: str
    role_title: str
    location: str
    external_url: str | None = None
    status: str
    applied_at: str | None = None
    follow_up_date: str | None = None
    notes: str | None = None
    is_demo: bool
    updated_at: datetime


class InterviewQuestionItem(BaseModel):
    category: str
    question: str
    answer_structure: str


class InterviewPrepOut(BaseModel):
    role_title: str
    organization: str
    grounded_skills: list[str]
    questions: list[InterviewQuestionItem]
    note: str
