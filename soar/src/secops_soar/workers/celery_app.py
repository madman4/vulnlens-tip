import httpx
from celery import Celery
from celery.schedules import crontab

from secops_soar.config import get_settings

settings = get_settings()
celery_app = Celery(
    "secops_soar",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
)
celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="Asia/Shanghai",
    enable_utc=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    broker_connection_retry_on_startup=True,
    beat_schedule={
        "sla-overdue-monitor-every-30m": {
            "task": "secops.sla.check_overdue",
            "schedule": crontab(minute="*/30"),
        }
    },
)


@celery_app.task(name="secops.health.ping")
def ping() -> dict:
    return {"status": "ok"}


@celery_app.task(name="secops.sla.check_overdue")
def check_sla_overdue() -> dict:
    try:
        resp = httpx.post("http://soar-api:8000/api/v1/sla/check", timeout=15.0)
        return resp.json() if resp.status_code < 400 else {"ok": False, "status": resp.status_code}
    except Exception as exc:
        return {"ok": False, "error": str(exc)[:200]}
