import json
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from secops_soar.infrastructure.database import IncidentTimeline
from secops_soar.infrastructure.redis import redis_client


def timeline_channel(tenant_id: UUID, incident_id: UUID) -> str:
    return f"secops.timeline.{tenant_id}.{incident_id}"


async def append_timeline(
    session: AsyncSession,
    *,
    tenant_id: UUID,
    incident_id: UUID,
    category: str,
    action_type: str,
    title: str,
    summary: str | None = None,
    level: str = "info",
    actor: dict | None = None,
    detail: dict | None = None,
) -> IncidentTimeline:
    # Incident row serialization is sufficient for the MVP. A dedicated sequence table
    # replaces this max() allocation when timeline write throughput becomes high.
    await session.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
        {"key": str(incident_id)},
    )
    current = await session.scalar(
        select(func.coalesce(func.max(IncidentTimeline.sequence_no), 0)).where(
            IncidentTimeline.incident_id == incident_id
        )
    )
    event = IncidentTimeline(
        tenant_id=tenant_id,
        incident_id=incident_id,
        sequence_no=int(current or 0) + 1,
        category=category,
        action_type=action_type,
        level=level,
        title=title,
        summary=summary,
        actor_snapshot=actor or {"type": "system", "name": "SecOps-SOAR"},
        detail_snapshot=detail or {},
        occurred_at=datetime.now(UTC),
    )
    session.add(event)
    await session.commit()
    await session.refresh(event)
    await redis_client.publish(timeline_channel(tenant_id, incident_id), json.dumps(to_dict(event)))
    return event


def to_dict(event: IncidentTimeline) -> dict:
    return {
        "id": str(event.id),
        "tenant_id": str(event.tenant_id),
        "incident_id": str(event.incident_id),
        "sequence_no": event.sequence_no,
        "category": event.category,
        "action_type": event.action_type,
        "level": event.level,
        "title": event.title,
        "summary": event.summary,
        "actor": event.actor_snapshot,
        "detail": event.detail_snapshot,
        "occurred_at": event.occurred_at.isoformat(),
    }

