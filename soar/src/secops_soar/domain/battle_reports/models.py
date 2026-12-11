from datetime import datetime
from enum import StrEnum
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, computed_field


class Severity(StrEnum):
    INFO = "info"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class SeverityInfo(BaseModel):
    code: Severity
    label: str
    color: str


class VulnerabilityInfo(BaseModel):
    title: str
    cve_ids: list[str] = Field(default_factory=list)
    summary: str = ""


class Commander(BaseModel):
    user_id: str
    display_name: str


class IncidentInfo(BaseModel):
    status: str
    status_label: str
    commander: Commander
    started_at: datetime
    sla_deadline_at: datetime | None = None


class Metrics(BaseModel):
    total_assets: int = Field(ge=0)
    matched_risk_assets: int = Field(ge=0)
    waf_patched_assets: int = Field(ge=0)
    upgraded_assets: int = Field(ge=0)
    verified_assets: int = Field(ge=0)
    unclaimed_work_orders: int = Field(ge=0)
    overdue_work_orders: int = Field(ge=0)
    exempted_assets: int = Field(default=0, ge=0)


class Progress(BaseModel):
    numerator: int
    denominator: int
    percent: float
    display_percent: int = Field(ge=0, le=100)
    calculation: str
    status: Literal["on_track", "at_risk", "delayed"]


class BusinessRanking(BaseModel):
    rank: int = Field(ge=1)
    business_unit_code: str
    business_unit_name: str
    total: int = Field(ge=0)
    claimed: int = Field(ge=0)
    fixed: int = Field(ge=0)
    verified: int = Field(ge=0)
    percent: int = Field(ge=0, le=100)
    mttr_minutes: int | None = Field(default=None, ge=0)


class Mention(BaseModel):
    dingtalk_user_id: str | None = None
    feishu_open_id: str | None = None
    wecom_userid: str | None = None


class UnclaimedEntry(BaseModel):
    work_order_id: str
    work_order_no: str
    business_unit_name: str
    owner_display_name: str
    due_at: datetime
    overdue_minutes: int = Field(ge=0)
    mention: Mention = Field(default_factory=Mention)


class Milestone(BaseModel):
    time: datetime
    label: str
    status: Literal["pending", "running", "success", "failed"]


class CardAction(BaseModel):
    id: str
    label: str
    style: Literal["primary", "default", "danger"] = "default"
    enabled: bool = True
    action_token: str | None = None
    url: str | None = None


class RenderPolicy(BaseModel):
    max_ranking_rows: int = Field(default=5, ge=1, le=20)
    max_blacklist_rows: int = Field(default=5, ge=1, le=20)
    show_mttr: bool = True
    locale: str = "zh-CN"
    timezone: str = "Asia/Shanghai"


class BattleReport(BaseModel):
    schema_: Literal["secops.battle_report/v1"] = Field(
        default="secops.battle_report/v1", alias="schema"
    )
    report_id: str
    incident_id: UUID
    incident_no: str
    revision: int = Field(ge=0)
    generated_at: datetime
    reason: str
    severity: SeverityInfo
    vulnerability: VulnerabilityInfo
    incident: IncidentInfo
    metrics: Metrics
    progress: Progress
    business_rankings: list[BusinessRanking] = Field(default_factory=list)
    unclaimed_blacklist: list[UnclaimedEntry] = Field(default_factory=list)
    milestones: list[Milestone] = Field(default_factory=list)
    actions: list[CardAction] = Field(default_factory=list)
    render_policy: RenderPolicy = Field(default_factory=RenderPolicy)

    @computed_field
    @property
    def title(self) -> str:
        return f"{self.severity.label} · {self.vulnerability.title}"

