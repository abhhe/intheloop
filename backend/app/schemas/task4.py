from datetime import datetime
from pydantic import BaseModel, Field


class AgentActionLink(BaseModel):
    label: str
    module_name: str
    href: str


class NextBestActionOut(BaseModel):
    title: str
    why_it_matters: str
    priority: str  # High | Medium | Low
    estimated_effort: str
    module_name: str
    href: str
    source_mode: str


class AgentChatRequest(BaseModel):
    message: str = Field(min_length=2, max_length=1500)


class AgentChatMessageOut(BaseModel):
    id: int
    role: str
    message: str
    recommended_actions: list[AgentActionLink] = []
    source_mode: str | None = None
    created_at: datetime


class AgentChatResponse(BaseModel):
    reply: str
    recommended_actions: list[AgentActionLink]
    source_mode: str
    disclaimer: str
    next_best_action: NextBestActionOut


class AgentContextOverviewOut(BaseModel):
    student_name: str
    readiness_score: int
    target_role: str | None = None
    skills_count: int
    pending_milestones_count: int
    projects_count: int
    resumes_count: int
    applications_count: int
    next_best_action: NextBestActionOut
    ai_provider_configured: bool
