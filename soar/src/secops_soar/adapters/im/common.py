from secops_soar.domain.battle_reports import BattleReport


def progress_bar(percent: int, width: int = 16) -> str:
    filled = round(width * max(0, min(percent, 100)) / 100)
    return "█" * filled + "░" * (width - filled)


def ranking_markdown(report: BattleReport) -> str:
    rows = report.business_rankings[: report.render_policy.max_ranking_rows]
    if not rows:
        return "暂无业务线数据"
    return "\n".join(
        f"{row.rank}. {row.business_unit_name}　{row.verified}/{row.total} · {row.percent}%"
        for row in rows
    )


def blacklist_markdown(report: BattleReport) -> str:
    rows = report.unclaimed_blacklist[: report.render_policy.max_blacklist_rows]
    if not rows:
        return "✅ 暂无超时未认领工单"
    return "\n".join(
        f"🔴 {row.business_unit_name} · {row.owner_display_name} · 超时 {row.overdue_minutes} 分钟"
        for row in rows
    )

