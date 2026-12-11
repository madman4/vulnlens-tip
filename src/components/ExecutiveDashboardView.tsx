import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  Bot,
  CheckCircle2,
  Database,
  ExternalLink,
  Flame,
  Newspaper,
  Radar,
  Search,
  Server,
  Shield,
  Siren,
  TrendingUp,
} from 'lucide-react';
import {
  fetchAiOverview,
  fetchAlertsOverview,
  fetchHotIntelRankings,
  fetchSoarIncidents,
  fetchSoarOverview,
  fetchSyncSources,
  type HotIntelResponse,
  type SoarIncidentSummary,
  type SoarOverview,
} from '../api';
import type { AiGeneratedRule, DashboardData, NavTab, SyncSource } from '../types';
import { safeExternalUrl } from '../utils/safeUrl';
import { KevBadge, SeverityBadge } from './SeverityBadge';

interface ExecutiveDashboardViewProps {
  dashboardData: DashboardData | null;
  onNavigate: (tab: NavTab) => void;
  onOpenCveDetail: (cveId: string) => void;
  onOpenSoarIncident: (incidentId: string) => void;
  onStartSoarIncident: (cveId: string) => Promise<void> | void;
}

export const ExecutiveDashboardView: React.FC<ExecutiveDashboardViewProps> = ({
  dashboardData,
  onNavigate,
  onOpenCveDetail,
  onOpenSoarIncident,
  onStartSoarIncident,
}) => {
  const [hotIntel, setHotIntel] = useState<HotIntelResponse | null>(null);
  const [soarOverview, setSoarOverview] = useState<SoarOverview | null>(null);
  const [incidents, setIncidents] = useState<SoarIncidentSummary[]>([]);
  const [aiRules, setAiRules] = useState<AiGeneratedRule[]>([]);
  const [sources, setSources] = useState<SyncSource[]>([]);
  const [alertStats, setAlertStats] = useState({ channels: 0, subscriptions: 0 });
  const [loading, setLoading] = useState(true);
  const [launchingCve, setLaunchingCve] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchHotIntelRankings({ days: 365 }).catch(() => null),
      fetchSoarOverview().catch(() => null),
      fetchSoarIncidents().catch(() => ({ items: [] })),
      fetchAiOverview().catch(() => ({ channels: [], rules: [] })),
      fetchSyncSources().catch(() => ({ sources: [], logs: [] })),
      fetchAlertsOverview().catch(() => ({ channels: [], subscriptions: [], logs: [] })),
    ])
      .then(([hot, soarOv, soarInc, ai, sync, alert]) => {
        if (!active) return;
        setHotIntel(hot);
        setSoarOverview(soarOv);
        setIncidents(soarInc?.items || []);
        setAiRules(ai?.rules || []);
        setSources(sync?.sources || []);
        setAlertStats({
          channels: (alert?.channels || []).filter((c) => c.enabled).length,
          subscriptions: (alert?.subscriptions || []).filter((s) => s.enabled).length,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const aiStageCounts = useMemo(() => {
    let detection = 0;
    let protection = 0;
    let monitoring = 0;
    for (const r of aiRules) {
      if (r.rule_type === 'waf_modsec') protection += 1;
      else if (r.rule_type === 'suricata' || r.rule_type === 'sigma') monitoring += 1;
      else detection += 1;
    }
    return { total: aiRules.length, detection, protection, monitoring };
  }, [aiRules]);

  const marqueeItems = useMemo(() => {
    const hotTop = (hotIntel?.rankings || []).slice(0, 8);
    if (hotTop.length > 0) return hotTop;
    return [];
  }, [hotIntel]);

  const topHotVulns = (hotIntel?.rankings || []).slice(0, 6);
  const activeIncidents = incidents.slice(0, 6);
  const recentArticles = (hotIntel?.articles || []).slice(0, 6);

  return (
    <div className="space-y-4">
      {/* 1. Heat-Driven Emergency Marquee Ticker */}
      {marqueeItems.length > 0 && (
        <div className="bg-white rounded-xl border border-rose-200/80 px-3.5 py-2 shadow-2xs flex items-center gap-3 overflow-hidden">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold shrink-0">
            <Flame className="w-3.5 h-3.5" />
            高热应急播报
          </div>
          <div className="flex-1 overflow-hidden relative">
            <div className="flex items-center gap-6 whitespace-nowrap animate-[marquee_38s_linear_infinite] hover:[animation-play-state:paused]">
              {[...marqueeItems, ...marqueeItems].map((item, idx) => (
                <button
                  key={`${item.cve_id}-${idx}`}
                  onClick={() => onOpenCveDetail(item.cve_id)}
                  className="inline-flex items-center gap-2 text-xs text-slate-700 hover:text-indigo-700 cursor-pointer"
                >
                  <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-mono text-[10px] font-bold">
                    应急分 {item.emergency_score}
                  </span>
                  <span className="font-mono font-bold text-slate-900">{item.cve_id}</span>
                  {item.matched_components[0] && (
                    <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                      {item.matched_components[0]}
                    </span>
                  )}
                  <span className="max-w-[280px] truncate text-slate-600">{item.title}</span>
                  <span className="text-[10px] text-orange-600 font-mono font-semibold">
                    热度 {item.hype_score} · 易用 {item.exploit_ease_score}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. Top 6 Full-Lifecycle Executive KPI Cards */}
      <div className={`grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 transition-opacity ${loading ? 'opacity-70' : ''}`}>
        <button
          onClick={() => onNavigate('hot_intel')}
          className="text-left bg-white rounded-xl border border-slate-200/80 hover:border-rose-300 p-4 shadow-2xs transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>P0建议立即应急</span>
            <Flame className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-rose-600 font-mono">
            {hotIntel?.stats.p0Immediate ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">高热度 + 低利用难度</div>
        </button>

        <button
          onClick={() => onNavigate('soar')}
          className="text-left bg-white rounded-xl border border-slate-200/80 hover:border-indigo-300 p-4 shadow-2xs transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>活跃SOAR应急事件</span>
            <Siren className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 font-mono">
            {soarOverview?.active_incidents ?? 0}
            <span className="text-xs font-normal text-slate-400 ml-1">/ 共{soarOverview?.total_incidents ?? 0}</span>
          </div>
          <div className="mt-1 text-[11px] text-rose-500">
            超期工单 {soarOverview?.overdue_work_orders ?? 0} 项
          </div>
        </button>

        <button
          onClick={() => onNavigate('soar')}
          className="text-left bg-white rounded-xl border border-slate-200/80 hover:border-emerald-300 p-4 shadow-2xs transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>工单闭环率/SLA</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-600 font-mono">
            {soarOverview?.overall_progress ?? 0}%
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            SLA达标 {soarOverview?.sla_rate ?? 100}% · MTTR {soarOverview?.avg_mttr_hours ?? 0}h
          </div>
        </button>

        <button
          onClick={() => onNavigate('soar')}
          className="text-left bg-white rounded-xl border border-slate-200/80 hover:border-sky-300 p-4 shadow-2xs transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>纳管企业资产</span>
            <Server className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 font-mono">
            {soarOverview?.total_assets ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            监控 {hotIntel?.stats.totalComponents ?? 99} 个核心组件
          </div>
        </button>

        <button
          onClick={() => onNavigate('ai')}
          className="text-left bg-white rounded-xl border border-slate-200/80 hover:border-purple-300 p-4 shadow-2xs transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>AI防线规则储备</span>
            <Bot className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 font-mono">
            {aiStageCounts.total}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            检{aiStageCounts.detection} · 防{aiStageCounts.protection} · 监{aiStageCounts.monitoring}
          </div>
        </button>

        <button
          onClick={() => onNavigate('trends')}
          className="text-left bg-white rounded-xl border border-slate-200/80 hover:border-indigo-300 p-4 shadow-2xs transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>全库真实CVE底座</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 font-mono">
            {dashboardData ? dashboardData.kpis.totalVulnerabilities.toLocaleString() : '—'}
          </div>
          <div className="mt-1 text-[11px] text-indigo-600 font-medium">
            本年 +{dashboardData ? dashboardData.kpis.periodNew.toLocaleString() : '—'} · 看趋势 →
          </div>
        </button>
      </div>

      {/* 3. Main Operational Row: Hot Enterprise Vulns TOP 6 + Active SOAR Incidents */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: Hot Enterprise Component Vulns TOP 6 */}
        <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-rose-600" />
              <span className="text-sm font-bold text-slate-900">全网高热应急漏洞 TOP 6（企业通用组件降噪）</span>
            </div>
            <button
              onClick={() => onNavigate('hot_intel')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              全部热点研判 <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {topHotVulns.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">正在加载高热企业组件漏洞排行...</div>
            ) : (
              topHotVulns.map((item, idx) => (
                <div key={item.cve_id} className="p-3.5 hover:bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-mono font-extrabold text-slate-400">#{idx + 1}</span>
                      <button
                        onClick={() => onOpenCveDetail(item.cve_id)}
                        className="font-mono font-bold text-indigo-700 hover:underline cursor-pointer"
                      >
                        {item.cve_id}
                      </button>
                      <SeverityBadge severity={item.severity as any} />
                      {item.is_kev === 1 && <KevBadge />}
                      {item.matched_components.slice(0, 2).map((c) => (
                        <span key={c} className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                          {c}
                        </span>
                      ))}
                    </div>
                    <div
                      onClick={() => onOpenCveDetail(item.cve_id)}
                      className="text-xs font-semibold text-slate-800 line-clamp-1 cursor-pointer hover:text-indigo-700"
                    >
                      {item.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                      <span>应急分 <b className="font-mono text-rose-600">{item.emergency_score}</b></span>
                      <span>炒作热度 <b className="font-mono text-orange-600">{item.hype_score}</b></span>
                      <span>利用易度 <b className="font-mono text-indigo-700">{item.exploit_ease_score}</b></span>
                      <span>媒体提及 <b className="font-mono text-slate-700">{item.media_mentions}</b>篇</span>
                    </div>
                  </div>
                  <button
                    disabled={launchingCve === item.cve_id}
                    onClick={async () => {
                      setLaunchingCve(item.cve_id);
                      try {
                        await onStartSoarIncident(item.cve_id);
                      } finally {
                        setLaunchingCve(null);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Siren className="w-3 h-3" />
                    {launchingCve === item.cve_id ? '立案中...' : '一键应急'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Active SOAR Emergency Incidents */}
        <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Siren className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-bold text-slate-900">SOAR 应急响应实时进展</span>
            </div>
            <button
              onClick={() => onNavigate('soar')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              进入指挥台 <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {activeIncidents.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                <div>当前暂无活跃应急事件</div>
                <div>点击左侧高热漏洞「一键应急」即可立即启动SOAR全链路处置</div>
              </div>
            ) : (
              activeIncidents.map((inc) => (
                <button
                  key={inc.id}
                  onClick={() => onOpenSoarIncident(inc.id)}
                  className="w-full text-left p-3.5 hover:bg-indigo-50/40 transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-indigo-700">{inc.incident_no}</span>
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                        style={{ backgroundColor: inc.severity_color }}
                      >
                        {inc.severity_label}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        inc.status === 'closed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {inc.status_label} · {inc.progress_pct}%
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-800 line-clamp-1">{inc.title}</div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>负责人：{inc.commander} · 工单 {inc.verified_work_orders}/{inc.total_work_orders}</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {inc.cve_id || '自定义'}
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${inc.status === 'closed' ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                      style={{ width: `${inc.progress_pct}%` }}
                    />
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 4. Bottom Row: Live Security Media Feed + Defense & Platform Health */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: Live Security Media Articles */}
        <div className="xl:col-span-6 bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-bold text-slate-900">全网权威安全媒体最新情报</span>
            </div>
            <button
              onClick={() => onNavigate('hot_intel')}
              className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              更多媒体流 →
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentArticles.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">暂无媒体文章，可前往「热点情报研判」一键拉取</div>
            ) : (
              recentArticles.map((art) => {
                const href = safeExternalUrl(art.url);
                return (
                  <div key={art.id} className="px-4 py-2.5 hover:bg-slate-50/70 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-white text-[10px] font-bold">
                          {art.source_name}
                        </span>
                        {art.extracted_cves.slice(0, 2).map((cve) => (
                          <button
                            key={cve}
                            onClick={() => onOpenCveDetail(cve)}
                            className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-mono text-[10px] font-bold cursor-pointer"
                          >
                            {cve}
                          </button>
                        ))}
                        {art.matched_components.slice(0, 2).map((c) => (
                          <span key={c} className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                            {c}
                          </span>
                        ))}
                      </div>
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-slate-800 hover:text-indigo-700 line-clamp-1 inline-flex items-center gap-1"
                        >
                          {art.title} <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                        </a>
                      ) : (
                        <div className="font-semibold text-slate-800 line-clamp-1">{art.title}</div>
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 whitespace-nowrap pt-0.5">
                      {new Date(art.published_at).toLocaleDateString()}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: 3-Stage AI Defense Coverage + 7 Data Sources + Alert Channels Health */}
        <div className="xl:col-span-6 bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              防线覆盖与平台运行健康
            </span>
            <button
              onClick={() => onNavigate('trends')}
              className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              查看CVE趋势大盘 →
            </button>
          </div>

          {/* 3-Stage AI Defense Rules */}
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <button
              onClick={() => onNavigate('ai')}
              className="p-3 rounded-xl border border-sky-200/80 bg-sky-50/50 text-left cursor-pointer hover:bg-sky-50"
            >
              <div className="flex items-center gap-1.5 text-sky-800 font-bold">
                <Search className="w-3.5 h-3.5" /> 01 检测规则
              </div>
              <div className="mt-1 text-xl font-extrabold font-mono text-sky-900">{aiStageCounts.detection}</div>
              <div className="text-[10px] text-slate-500">Nuclei / Python巡检</div>
            </button>
            <button
              onClick={() => onNavigate('ai')}
              className="p-3 rounded-xl border border-emerald-200/80 bg-emerald-50/50 text-left cursor-pointer hover:bg-emerald-50"
            >
              <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                <Shield className="w-3.5 h-3.5" /> 02 防护规则
              </div>
              <div className="mt-1 text-xl font-extrabold font-mono text-emerald-900">{aiStageCounts.protection}</div>
              <div className="text-[10px] text-slate-500">ModSecurity / WAF</div>
            </button>
            <button
              onClick={() => onNavigate('ai')}
              className="p-3 rounded-xl border border-purple-200/80 bg-purple-50/50 text-left cursor-pointer hover:bg-purple-50"
            >
              <div className="flex items-center gap-1.5 text-purple-800 font-bold">
                <Radar className="w-3.5 h-3.5" /> 03 监控规则
              </div>
              <div className="mt-1 text-xl font-extrabold font-mono text-purple-900">{aiStageCounts.monitoring}</div>
              <div className="text-[10px] text-slate-500">Suricata / Sigma SIEM</div>
            </button>
          </div>

          {/* 7 Official Sources & Alert Channels Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
            <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-1.5">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span className="inline-flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-indigo-600" /> 官方漏洞数据源
                </span>
                <button onClick={() => onNavigate('sync')} className="text-[11px] text-indigo-600 font-semibold cursor-pointer">
                  管理 →
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {sources.map((s) => (
                  <span
                    key={s.id}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      s.enabled ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-1.5">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span className="inline-flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-amber-600" /> 高危预警与多IM联动
                </span>
                <button onClick={() => onNavigate('alerts')} className="text-[11px] text-indigo-600 font-semibold cursor-pointer">
                  配置 →
                </button>
              </div>
              <div className="text-[11px] text-slate-600 leading-relaxed">
                已启用 <b className="font-mono text-slate-900">{alertStats.channels}</b> 个通知通道 ·{' '}
                <b className="font-mono text-slate-900">{alertStats.subscriptions}</b> 条高危订阅策略，命中 P0/KEV 自动触发 SOAR 立案与多 IM 战报下发。
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
