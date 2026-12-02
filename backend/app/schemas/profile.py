from datetime import datetime
from pydantic import BaseModel, Field


class SkillInput(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    category: str = Field(default="Technical", max_length=80)
    proficiency: str = Field(default="Beginner", max_length=40)
    proficiency_level: int = Field(default=2, ge=1, le=5)


class SkillOut(BaseModel):
    id: int
    name: str
    category: str
    proficiency: str
    proficiency_level: int
    verified_source: str


class EducationInput(BaseModel):
    college_name: str = Field(min_length=2, max_length=200)
    degree: str = Field(min_length=2, max_length=100)
    branch: str = Field(min_length=2, max_length=120)
    academic_year: int = Field(ge=1, le=6)
    graduation_year: int | None = Field(default=None, ge=2020, le=2035)
    cgpa: str | None = Field(default=None, max_length=20)


class EducationOut(EducationInput):
    id: int
    is_primary: bool

    model_config = {"from_attributes": True}


class CareerGoalInput(BaseModel):
    target_role: str = Field(min_length=2, max_length=150)
    learning_goal: str = Field(min_length=2, max_length=1000)
    timeline_months: int = Field(default=6, ge=1, le=48)


class CareerGoalOut(CareerGoalInput):
    id: int
    status: str

    model_config = {"from_attributes": True}


class OnboardingRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    college_name: str = Field(min_length=2, max_length=200)
    degree: str = Field(min_length=2, max_length=100)
    branch: str = Field(min_length=2, max_length=120)
    academic_year: int = Field(ge=1, le=6)
    skills: list[SkillInput] = Field(min_length=1, max_length=30)
    career_interests: list[str] = Field(min_length=1, max_length=15)
    preferred_roles: list[str] = Field(min_length=1, max_length=10)
    learning_goal: str = Field(min_length=3, max_length=1000)
    timeline_months: int = Field(default=6, ge=1, le=48)


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    headline: str | None = Field(default=None, max_length=200)
    bio: str | None = Field(default=None, max_length=2000)
    github_username: str | None = Field(default=None, max_length=100)
    linkedin_url: str | None = Field(default=None, max_length=255)
    portfolio_url: str | None = Field(default=None, max_length=255)
    preferred_roles: list[str] | None = None
    education: EducationInput | None = None
    skills: list[SkillInput] | None = None
    career_interests: list[str] | None = None
    career_goal: CareerGoalInput | None = None


class StudentProfileOut(BaseModel):
    headline: str | None = None
    bio: str | None = None
    github_username: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None
    preferred_roles: list[str] = []
    readiness_score: int = 0


class FullProfileOut(BaseModel):
    id: int
    email: str
    full_name: str
    onboarding_completed: bool
    profile: StudentProfileOut
    education: list[EducationOut]
    skills: list[SkillOut]
    career_interests: list[str]
    career_goals: list[CareerGoalOut]


class ActivityOut(BaseModel):
    id: int
    module_name: str
    action: str
    details: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class DashboardStats(BaseModel):
    readiness_score: int
    skills_count: int
    roadmap_completed: int
    roadmap_total: int
    projects_count: int
    saved_opportunities_count: int


class DashboardSummaryOut(BaseModel):
    profile: FullProfileOut
    stats: DashboardStats
    recent_activity: list[ActivityOut]
