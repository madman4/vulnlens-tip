from abc import ABC, abstractmethod
from dataclasses import dataclass
from enum import StrEnum
from typing import Any

from secops_soar.domain.battle_reports import BattleReport


class IMPlatform(StrEnum):
    DINGTALK = "dingtalk"
    FEISHU = "feishu"
    WECOM = "wecom"


@dataclass(frozen=True, slots=True)
class RenderedCard:
    platform: IMPlatform
    content_type: str
    payload: dict[str, Any]
    supports_in_place_update: bool


class IMAdapter(ABC):
    platform: IMPlatform

    @abstractmethod
    def render_battle_report(self, report: BattleReport) -> RenderedCard: ...

