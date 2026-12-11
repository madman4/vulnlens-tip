from secops_soar.adapters.im.base import IMAdapter, IMPlatform, RenderedCard
from secops_soar.adapters.im.common import blacklist_markdown, progress_bar, ranking_markdown
from secops_soar.domain.battle_reports import BattleReport


class FeishuAdapter(IMAdapter):
    platform = IMPlatform.FEISHU

    def render_battle_report(self, report: BattleReport) -> RenderedCard:
        m = report.metrics
        elements: list[dict] = [
            {
                "tag": "markdown",
                "element_id": "metrics",
                "content": (
                    f"**排查资产** {m.total_assets}　**命中风险** {m.matched_risk_assets}\n"
                    f"**WAF 防护** {m.waf_patched_assets}　**已升级** {m.upgraded_assets}\n"
                    f"**复测通过** {m.verified_assets}　**超时未认领** {m.overdue_work_orders}"
                ),
            },
            {
                "tag": "markdown",
                "element_id": "progress",
                "content": (
                    f"**整体修复进度：{report.progress.display_percent}%**\n"
                    f"{progress_bar(report.progress.display_percent)}"
                ),
            },
            {
                "tag": "markdown",
                "element_id": "rankings",
                "content": f"**业务线修复排行**\n{ranking_markdown(report)}",
            },
            {
                "tag": "markdown",
                "element_id": "blacklist",
                "content": f"**超时未认领**\n{blacklist_markdown(report)}",
            },
        ]
        for action in report.actions:
            button: dict = {
                "tag": "button",
                "element_id": f"action_{action.id}",
                "text": {"tag": "plain_text", "content": action.label},
                "type": "primary" if action.style == "primary" else "default",
                "disabled": not action.enabled,
            }
            if action.url:
                button["behaviors"] = [{"type": "open_url", "default_url": action.url}]
            else:
                button["value"] = {"action": action.id, "token": action.action_token or ""}
            elements.append(button)

        payload = {
            "schema": "2.0",
            "config": {
                "update_multi": True,
                "summary": {"content": f"{report.title}：修复进度 {report.progress.display_percent}%"},
            },
            "header": {
                "template": "red" if report.severity.code.value == "critical" else "orange",
                "title": {"tag": "plain_text", "content": report.title},
                "subtitle": {
                    "tag": "plain_text",
                    "content": f"{report.incident.status_label} · revision {report.revision}",
                },
            },
            "body": {"elements": elements},
        }
        return RenderedCard(self.platform, "interactive", payload, True)

