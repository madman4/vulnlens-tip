from secops_soar.adapters.im.base import IMAdapter, IMPlatform, RenderedCard
from secops_soar.adapters.im.common import blacklist_markdown, progress_bar, ranking_markdown
from secops_soar.domain.battle_reports import BattleReport


class DingTalkAdapter(IMAdapter):
    platform = IMPlatform.DINGTALK

    def render_battle_report(self, report: BattleReport) -> RenderedCard:
        m = report.metrics
        payload = {
            "cardTemplateId": "secops_battle_report_v1",
            "outTrackId": f"{report.incident_id}:{report.revision}",
            "cardData": {
                "cardParamMap": {
                    "title": report.title,
                    "status": report.incident.status_label,
                    "commander": report.incident.commander.display_name,
                    "total_assets": str(m.total_assets),
                    "matched_assets": str(m.matched_risk_assets),
                    "waf_patched_assets": str(m.waf_patched_assets),
                    "upgraded_assets": str(m.upgraded_assets),
                    "verified_assets": str(m.verified_assets),
                    "progress_percent": str(report.progress.display_percent),
                    "progress_bar": progress_bar(report.progress.display_percent),
                    "rankings": ranking_markdown(report),
                    "blacklist": blacklist_markdown(report),
                    "revision": str(report.revision),
                    "updated_at": report.generated_at.isoformat(),
                }
            },
            "callbackType": "STREAM",
        }
        return RenderedCard(self.platform, "interactive_card", payload, True)

