from secops_soar.adapters.im.base import IMAdapter, IMPlatform, RenderedCard
from secops_soar.adapters.im.common import blacklist_markdown, progress_bar, ranking_markdown
from secops_soar.domain.battle_reports import BattleReport


class WeComAdapter(IMAdapter):
    platform = IMPlatform.WECOM

    def render_battle_report(self, report: BattleReport) -> RenderedCard:
        m = report.metrics
        content = (
            f"# {report.title}\n"
            f"> 状态：**{report.incident.status_label}**　负责人：{report.incident.commander.display_name}\n\n"
            f"> 排查资产：<font color=\"info\">{m.total_assets}</font>　"
            f"命中风险：<font color=\"warning\">{m.matched_risk_assets}</font>\n"
            f"> WAF 防护：{m.waf_patched_assets}　已升级：{m.upgraded_assets}　"
            f"复测通过：<font color=\"info\">{m.verified_assets}</font>\n\n"
            f"**整体修复进度：{report.progress.display_percent}%**\n"
            f"`{progress_bar(report.progress.display_percent)}`\n\n"
            f"**业务线修复排行**\n{ranking_markdown(report)}\n\n"
            f"**超时未认领**\n{blacklist_markdown(report)}\n\n"
            f"> 更新时间：{report.generated_at.isoformat()} · revision {report.revision}"
        )
        payload = {"msgtype": "markdown", "markdown": {"content": content}}
        return RenderedCard(self.platform, "markdown", payload, False)

