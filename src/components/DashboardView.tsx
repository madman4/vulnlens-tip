import React, { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ChevronRight,
  Database,
  Flame,
  History,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import type { DashboardData, RingData, Severity, TimeRange, VulnFilterState } from '../types';
import { EChartBox } from './EChartBox';
import { KevBadge, SEVERITY_META, SeverityBadge } from './SeverityBadge';
import { VennDiagram } from './VennDiagram';

interface DashboardViewProps {
  data: DashboardData | null;
  loading: boolean;
  timeRange: TimeRange;
  onChangeTimeRange: (range: TimeRange) => void;
  onOpenDetail: (cveId: string) => void;
  onDrillDown: (filters: VulnFilterState) => void;
}

const TIME_RANGES: Array<{ key: TimeRange; label: string }> = [
  { key: 'day', label: '日' },
  { key: 'week', label: '周' },
  { key: 'month', label: '月' },
  { key: 'quarter', label: '季度' },
  { key: 'year', label: '年度' },
];

const PALETTES: Record<string, string[]> = {
  cvssV3: ['#DC2626', '#EA580C', '#D97706', '#2563EB', '#94A3B8'],
  cvssV2: ['#EA580C', '#D97706', '#2563EB', '#CBD5E1'],
  epss: ['#DC2626', '#F97316', '#EAB308', '#3B82F6'],
  pocChain: ['#E11D48', '#7C3AED', '#2563EB', '#CBD5E1'],
  cweTop: ['#4F46E5', '#2563EB', '#0EA5E9', '#14B8A6', '#F59E0B', '#EA580C', '#EF4444'],
  ecosystem: ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#64748B'],
  severity: ['#DC2626', '#EA580C', '#D97706', '#2563EB'],
};

const OverviewDonutCard: React.FC<{
  title: string;
  subtitle: string;
  ring: RingData;
  onClickSeverity: (sev: Severity) => void;
}> = ({ title, subtitle, ring, onClickSeverity }) => {
  const option: EChartsOption = useMemo(
    () => ({
      tooltip: {
        trigger: 'item',
        backgroundColor: '#0F172A',
        borderWidth: 0,
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: '{b}: <b>{c}</b> ({d}%)',
      },
      series: [
        {
          type: 'pie',
          radius: ['66%', '86%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          label: { show: false },
          itemStyle: { borderColor: '#FFFFFF', borderWidth: 2 },
          data: ring.breakdown.map((b) => ({
            name: b.name,
            value: b.count,
            itemStyle: { color: SEVERITY_META[b.key].color },
          })),
        },
      ],
    }),
    [ring]
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs hover:border-indigo-200 transition-colors">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-slate-800">{title}</h3>
        <span className="text-[11px] text-slate-400">{subtitle}</span>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative w-28 h-28 shrink-0">
          <EChartBox option={option} height={112} />
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xl font-extrabold text-slate-900 tabular-nums leading-none">
              {ring.total.toLocaleString()}
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5">Total</span>
          </div>
        </div>
        <div className="flex-1 space-y-1.5">
          {ring.breakdown.map((b) => (
            <button
              key={b.key}
              onClick={() => onClickSeverity(b.key)}
              className="w-full group flex flex-col gap-0.5 text-xs hover:bg-slate-50 px-1.5 py-0.5 rounded transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600 font-medium text-[11px]">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: SEVERITY_META[b.key].color }}
                  />
                  {b.name}
                </span>
                <span className="font-semibold text-slate-800 tabular-nums text-[11px]">
                  {b.count} <span className="text-slate-400 font-normal ml-0.5">{b.pct}%</span>
                </span>
              </div>
              <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(b.pct, b.count > 0 ? 3 : 0)}%`,
                    backgroundColor: SEVERITY_META[b.key].color,
                  }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

function buildCompactDonutOption(
  items: Array<{ name: string; value: number; key?: string }>,
  colors: string[]
): EChartsOption {
  const total = items.reduce((acc, cur) => acc + cur.value, 0);
  return {
    tooltip: {
      trigger: 'item',
      backgroundColor: '#0F172A',
      borderWidth: 0,
      textStyle: { color: '#F8FAFC', fontSize: 12 },
      formatter: '{b}: <b>{c}</b> ({d}%)',
    },
    legend: {
      type: 'scroll',
      bottom: 0,
      left: 'center',
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      itemGap: 8,
      textStyle: { color: '#475569', fontSize: 11 },
    },
    series: [
      {
        type: 'pie',
        radius: ['48%', '74%'],
        center: ['50%', '41%'],
        itemStyle: { borderRadius: 5, borderColor: '#FFFFFF', borderWidth: 2 },
        label: {
          show: true,
          position: 'center',
          formatter: () => `{total|${total.toLocaleString()}}\n{sub|统计总数}`,
          rich: {
            total: { fontSize: 18, fontWeight: 700, color: '#0F172A', lineHeight: 22 },
            sub: { fontSize: 10, color: '#94A3B8', lineHeight: 14 },
          },
        },
        emphasis: {
          scale: true,
          scaleSize: 5,
        },
        color: colors,
        data: items,
      },
    ],
  };
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  loading,
  timeRange,
  onChangeTimeRange,
  onOpenDetail,
  onDrillDown,
}) => {
  const [card3Dim, setCard3Dim] = useState<'epss' | 'pocChain'>('epss');
  const [card4Dim, setCard4Dim] = useState<'severity' | 'ecosystem' | 'cweTop'>('severity');

  const AUG_2024_NOTE =
    '2024 年 8 月单月突增系 NVD 积压清理/时间字段偏移与 Linux 内核、Wordfence、微软等 CNA 集中批量放号叠加所致，并非该月真实安全风险突然翻倍。';

  const isAug2024Bucket = (label: string) => {
    if (!label) return false;
    return (
      label === '2024-08' ||
      label.startsWith('2024-08-') ||
      label === '2024-Q3' ||
      label === '2024' ||
      /^2024-W3[1-5]$/.test(label)
    );
  };

  const buildTrendTooltipFormatter = (params: any) => {
    const list = Array.isArray(params) ? params : [params];
    if (!list.length) return '';
    const axisLabel = list[0]?.axisValueLabel || list[0]?.name || '';
    const lines = list
      .filter((p: any) => p.componentType !== 'markPoint')
      .map(
        (p: any) =>
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:3px;">
            <span style="display:inline-flex;align-items:center;gap:6px;">
              <span style="width:7px;height:7px;border-radius:50%;background:${p.color};display:inline-block;"></span>
              <span style="color:#CBD5E1;">${p.seriesName}</span>
            </span>
            <b style="font-family:monospace;color:#FFFFFF;">${Number(p.value || 0).toLocaleString()}</b>
          </div>`
      )
      .join('');

    const noteHtml = isAug2024Bucket(axisLabel)
      ? `<div style="margin-top:8px;padding:6px 8px;border-radius:6px;background:rgba(245,158,11,0.16);border:1px solid rgba(245,158,11,0.45);color:#FDE68A;font-size:11px;line-height:1.45;max-width:320px;white-space:normal;">
          <b>📌 突增说明：</b>${AUG_2024_NOTE}
        </div>`
      : '';

    return `<div style="min-width:170px;">
      <div style="font-weight:700;font-family:monospace;margin-bottom:4px;color:#F8FAFC;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:4px;">${axisLabel}</div>
      ${lines}
      ${noteHtml}
    </div>`;
  };

  // 1. Overall Trend Line/Area Chart Option (Always-on draggable dataZoom slider + wheel zoom + 2024-08 spike annotation)
  const overallTrendOption: EChartsOption = useMemo(() => {
    if (!data) return {};
    const labels = data.trendSeries.map((d) => d.label);
    const spikeIdx = labels.indexOf('2024-08') >= 0 ? labels.indexOf('2024-08') : labels.indexOf('2024-Q3');
    const spikePoint =
      spikeIdx >= 0
        ? [
            {
              name: '2024-08 突增说明',
              coord: [labels[spikeIdx], data.trendSeries[spikeIdx].totalNew],
              value: '口径/批量放号',
              itemStyle: { color: '#F59E0B' },
              label: {
                show: true,
                formatter: '突增说明',
                color: '#FFFFFF',
                fontSize: 10,
                fontWeight: 700,
              },
              tooltip: {
                trigger: 'item',
                formatter: () =>
                  `<div style="max-width:300px;white-space:normal;line-height:1.5;"><b style="color:#FDE68A;">📌 2024 年 8 月突增说明</b><br/>${AUG_2024_NOTE}</div>`,
              },
            },
          ]
        : [];
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#0F172A',
        borderWidth: 0,
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: buildTrendTooltipFormatter,
      },
      legend: {
        top: 0,
        right: 0,
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 14,
        textStyle: { color: '#475569', fontSize: 11 },
      },
      grid: { left: 10, right: 24, top: 34, bottom: 44, containLabel: true },
      dataZoom: [
        {
          type: 'inside',
          start: 0,
          end: 100,
          zoomOnMouseWheel: true,
          moveOnMouseMove: true,
        },
        {
          type: 'slider',
          show: true,
          realtime: true,
          height: 22,
          bottom: 4,
          start: 0,
          end: 100,
          showDataShadow: true,
          showDetail: true,
          brushSelect: true,
          borderColor: '#E2E8F0',
          backgroundColor: '#F8FAFC',
          fillerColor: 'rgba(79,70,229,0.16)',
          handleSize: '110%',
          handleStyle: {
            color: '#4F46E5',
            borderColor: '#FFFFFF',
            borderWidth: 1.5,
          },
          moveHandleSize: 5,
          moveHandleStyle: { color: '#6366F1' },
          dataBackground: {
            lineStyle: { color: '#CBD5E1', width: 1 },
            areaStyle: { color: '#E2E8F0', opacity: 0.45 },
          },
          selectedDataBackground: {
            lineStyle: { color: '#4F46E5', width: 1.2 },
            areaStyle: { color: '#818CF8', opacity: 0.25 },
          },
          textStyle: { color: '#475569', fontSize: 10 },
        },
      ],
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: labels,
        axisLine: { lineStyle: { color: '#E2E8F0' } },
        axisLabel: { color: '#64748B', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
        axisLabel: { color: '#64748B', fontSize: 11 },
      },
      series: [
        {
          name: '新增总数',
          type: 'line',
          smooth: 0.3,
          showSymbol: labels.length <= 24,
          symbolSize: 5,
          itemStyle: { color: '#4F46E5' },
          lineStyle: { width: 2.2 },
          markPoint: spikePoint.length ? { symbol: 'pin', symbolSize: 44, data: spikePoint as any } : undefined,
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(79,70,229,0.22)' },
                { offset: 1, color: 'rgba(79,70,229,0.01)' },
              ],
            },
          },
          data: data.trendSeries.map((d) => d.totalNew),
        },
        {
          name: '更新总数',
          type: 'line',
          smooth: 0.3,
          showSymbol: labels.length <= 24,
          symbolSize: 5,
          itemStyle: { color: '#0EA5E9' },
          lineStyle: { width: 1.8, type: 'dashed' },
          data: data.trendSeries.map((d) => d.totalUpdated),
        },
        {
          name: '高危/超危',
          type: 'line',
          smooth: 0.3,
          showSymbol: labels.length <= 24,
          symbolSize: 5,
          itemStyle: { color: '#DC2626' },
          lineStyle: { width: 2 },
          data: data.trendSeries.map((d) => d.highCritical),
        },
        {
          name: '含公开 PoC',
          type: 'line',
          smooth: 0.3,
          showSymbol: labels.length <= 24,
          symbolSize: 5,
          itemStyle: { color: '#10B981' },
          lineStyle: { width: 1.8 },
          data: data.trendSeries.map((d) => d.exploitable),
        },
      ],
    };
  }, [data]);

  // 2. Severity Stacked Area Trend Curve (Always-on draggable dataZoom slider + wheel zoom + 2024-08 spike annotation)
  const severityTrendOption: EChartsOption = useMemo(() => {
    if (!data) return {};
    const labels = data.trendSeries.map((d) => d.label);
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#0F172A',
        borderWidth: 0,
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: buildTrendTooltipFormatter,
      },
      legend: {
        top: 0,
        right: 0,
        icon: 'roundRect',
        itemWidth: 10,
        itemHeight: 8,
        itemGap: 12,
        textStyle: { color: '#475569', fontSize: 11 },
      },
      grid: { left: 10, right: 24, top: 34, bottom: 44, containLabel: true },
      dataZoom: [
        {
          type: 'inside',
          start: 0,
          end: 100,
          zoomOnMouseWheel: true,
          moveOnMouseMove: true,
        },
        {
          type: 'slider',
          show: true,
          realtime: true,
          height: 22,
          bottom: 4,
          start: 0,
          end: 100,
          showDataShadow: true,
          showDetail: true,
          brushSelect: true,
          borderColor: '#E2E8F0',
          backgroundColor: '#F8FAFC',
          fillerColor: 'rgba(220,38,38,0.14)',
          handleSize: '110%',
          handleStyle: {
            color: '#DC2626',
            borderColor: '#FFFFFF',
            borderWidth: 1.5,
          },
          moveHandleSize: 5,
          moveHandleStyle: { color: '#EF4444' },
          dataBackground: {
            lineStyle: { color: '#CBD5E1', width: 1 },
            areaStyle: { color: '#E2E8F0', opacity: 0.45 },
          },
          selectedDataBackground: {
            lineStyle: { color: '#DC2626', width: 1.2 },
            areaStyle: { color: '#F87171', opacity: 0.25 },
          },
          textStyle: { color: '#475569', fontSize: 10 },
        },
      ],
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: labels,
        axisLine: { lineStyle: { color: '#E2E8F0' } },
        axisLabel: { color: '#64748B', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
        axisLabel: { color: '#64748B', fontSize: 11 },
      },
      series: [
        {
          name: '超危',
          type: 'line',
          stack: 'sev',
          smooth: 0.3,
          showSymbol: false,
          itemStyle: { color: '#DC2626' },
          areaStyle: { opacity: 0.8 },
          data: data.trendSeries.map((d) => d.critical),
        },
        {
          name: '高危',
          type: 'line',
          stack: 'sev',
          smooth: 0.3,
          showSymbol: false,
          itemStyle: { color: '#EA580C' },
          areaStyle: { opacity: 0.72 },
          data: data.trendSeries.map((d) => d.high),
        },
        {
          name: '中危',
          type: 'line',
          stack: 'sev',
          smooth: 0.3,
          showSymbol: false,
          itemStyle: { color: '#F59E0B' },
          areaStyle: { opacity: 0.65 },
          data: data.trendSeries.map((d) => d.medium),
        },
        {
          name: '低危',
          type: 'line',
          stack: 'sev',
          smooth: 0.3,
          showSymbol: false,
          itemStyle: { color: '#3B82F6' },
          areaStyle: { opacity: 0.55 },
          data: data.trendSeries.map((d) => d.low),
        },
      ],
    };
  }, [data]);

  // 3. 4-Column Multi-Dimension Donut Options
  const cvssV3Option = useMemo(
    () => (data ? buildCompactDonutOption(data.dimensions.cvssV3, PALETTES.cvssV3) : {}),
    [data]
  );
  const cvssV2Option = useMemo(
    () => (data ? buildCompactDonutOption(data.dimensions.cvssV2, PALETTES.cvssV2) : {}),
    [data]
  );
  const card3Option = useMemo(
    () => (data ? buildCompactDonutOption(data.dimensions[card3Dim], PALETTES[card3Dim]) : {}),
    [data, card3Dim]
  );
  const card4Option = useMemo(
    () => (data ? buildCompactDonutOption(data.dimensions[card4Dim], PALETTES[card4Dim]) : {}),
    [data, card4Dim]
  );

  if (loading && !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white rounded-xl border border-slate-200" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 h-72 bg-white rounded-xl border border-slate-200" />
          <div className="lg:col-span-5 h-72 bg-white rounded-xl border border-slate-200" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const DeltaPill = ({ val }: { val: number }) => {
    const up = val >= 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${
          up ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
        }`}
      >
        {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        {Math.abs(val)}%
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Emergency High-Risk CVE Marquee Ticker */}
      {data.priorityReport.length > 0 && (
        <div className="bg-white rounded-xl border border-rose-200/80 shadow-2xs overflow-hidden flex items-center h-10">
          <div className="h-full px-3.5 bg-rose-50 border-r border-rose-200/80 flex items-center gap-1.5 shrink-0 z-10">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            <span className="text-xs font-bold text-rose-700 whitespace-nowrap">今日应急高危预警</span>
          </div>
          <div className="flex-1 overflow-hidden relative">
            <div className="animate-vuln-marquee items-center gap-8 px-4">
              {[...data.priorityReport, ...data.priorityReport].map((item, idx) => (
                <button
                  key={`${item.cve_id}-${idx}`}
                  onClick={() => onOpenDetail(item.cve_id)}
                  className="inline-flex items-center gap-2 text-xs hover:text-indigo-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                    {item.severity === 'CRITICAL' ? '超危' : '高危'}
                  </span>
                  <span className="font-mono font-bold text-slate-900">{item.cve_id}</span>
                  <span className="text-slate-600 max-w-[300px] truncate">{item.title}</span>
                  {item.is_kev === 1 && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-semibold">
                      CISA KEV 在野
                    </span>
                  )}
                  <span className="font-mono text-[11px] text-slate-400">
                    CVSS {item.cvss_v3_score?.toFixed(1) ?? '-'} · EPSS {(item.epss_score * 100).toFixed(1)}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ROW 1: 5-Column Executive KPI Strip (All-Time Historical Total + Calendar Year Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {/* Card 0: All-Time Historical Total (1999 - 2026) — Consistent Clean White Style */}
        <div
          onClick={() => onDrillDown({})}
          className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs hover:border-indigo-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              历史所有漏洞总数
            </span>
            <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center group-hover:scale-105 transition-transform">
              <History className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {data.kpis.totalVulnerabilities.toLocaleString()}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold font-mono">
              1999–{data.meta.calendarYear}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
            <span>全量历史累计 (28 年)</span>
            <span className="text-slate-400 font-mono">cvelistV5</span>
          </div>
        </div>

        {/* Card 1: Current Calendar Year Total */}
        <div
          onClick={() => onDrillDown({ range: 'year' })}
          className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs hover:border-indigo-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              {data.meta.calendarYear} 自然年漏洞总计
            </span>
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Database className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {data.kpis.periodNew.toLocaleString()}
            </span>
            <DeltaPill val={data.kpis.periodNewDelta} />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
            <span>{data.meta.startDate} 至今</span>
            <span className="text-slate-400">同比去年</span>
          </div>
        </div>

        {/* Card 2: Daily High/Critical Added (Actual Today Count — NOT average) */}
        <div
          onClick={() => onDrillDown({ severity: 'CRITICAL,HIGH', range: 'day' })}
          className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs hover:border-red-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              每日高危/超危新增
            </span>
            <div className="w-7 h-7 rounded-lg bg-red-50 text-red-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Flame className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-red-600 tabular-nums">
              {data.kpis.todayHighCritical.toLocaleString()}
            </span>
            <span className="text-[11px] text-slate-400">条 (今日)</span>
            <DeltaPill val={data.kpis.highCriticalDelta} />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
            <span>{data.meta.endDate} 当日新增</span>
            <span>本年累计 <b>{data.kpis.periodHighCritical.toLocaleString()}</b></span>
          </div>
        </div>

        {/* Card 3: Daily Total Updated (Actual Today Count) */}
        <div
          onClick={() => onDrillDown({ sort: 'updated_desc', range: 'day' })}
          className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs hover:border-sky-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              每日总更新漏洞数
            </span>
            <div className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <RefreshCw className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {data.kpis.todayUpdated.toLocaleString()}
            </span>
            <span className="text-[11px] text-slate-400">条 (今日)</span>
            <DeltaPill val={data.kpis.updatedDelta} />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
            <span>{data.meta.endDate} 当日更新</span>
            <span>本年更新 <b>{data.kpis.periodUpdated.toLocaleString()}</b></span>
          </div>
        </div>

        {/* Card 4: CISA KEV & Public PoC */}
        <div
          onClick={() => onDrillDown({ is_kev: true })}
          className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs hover:border-rose-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              实战威胁 (KEV & PoC)
            </span>
            <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <ShieldAlert className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {data.kpis.totalKev.toLocaleString()}
            </span>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700">
              CISA KEV
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              本年 PoC <b className="text-emerald-600">{data.kpis.periodExploitable.toLocaleString()}</b>
            </span>
            <span>本年 KEV <b>{data.kpis.periodKev}</b></span>
          </div>
        </div>
      </div>

      {/* Dynamic Scope Control Bar — Positioned right below Fixed KPI Cards & above Dynamic Charts */}
      <div className="bg-white rounded-xl border border-slate-200/80 px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <span className="w-1.5 h-4 rounded-full bg-indigo-600" />
          <span className="font-bold text-slate-800">趋势与多维分布分析</span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-500">
            下方曲线、环形图、韦恩图及多维扇形图随所选粒度联动（当前：
            <b className="text-indigo-600 font-semibold">{data.meta.dynamicLabel}</b>
            <span className="font-mono text-slate-400 ml-1">
              {data.meta.dynamicStartDate} ~ {data.meta.endDate}
            </span>
            ）
          </span>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/70">
          <Calendar className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5" />
          {TIME_RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => onChangeTimeRange(r.key)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                timeRange === r.key
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* ROW 2 (PROMOTED TO TOP!): Overall Trend Curve + Severity Stacked Trend Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-indigo-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">
                总的漏洞趋势曲线图大盘
              </h2>
              <p className="text-[11px] text-slate-400">
                {data.meta.label} · 对比新增、更新、高危/超危与公开 PoC 趋势
              </p>
            </div>
          </div>
          <EChartBox option={overallTrendOption} height={295} />
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-4 h-4 text-rose-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">
                漏洞等级趋势堆叠曲线图
              </h2>
              <p className="text-[11px] text-slate-400">
                超危 / 高危 / 中危 / 低危随周期结构演变
              </p>
            </div>
          </div>
          <EChartBox option={severityTrendOption} height={295} />
        </div>
      </div>

      {/* ROW 3: 3-Column Overview Donut Rings (Dynamic with selected time range) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <OverviewDonutCard
          title="Pre-NVD 待补全漏洞"
          subtitle={data.meta.dynamicLabel}
          ring={data.overviewRings.preNvd}
          onClickSeverity={(sev) => onDrillDown({ severity: sev, range: data.meta.range })}
        />
        <OverviewDonutCard
          title="新增漏洞分布 (New)"
          subtitle={data.meta.dynamicLabel}
          ring={data.overviewRings.newVulns}
          onClickSeverity={(sev) => onDrillDown({ severity: sev, range: data.meta.range })}
        />
        <OverviewDonutCard
          title="更新漏洞分布 (Updated)"
          subtitle={data.meta.dynamicLabel}
          ring={data.overviewRings.updatedVulns}
          onClickSeverity={(sev) =>
            onDrillDown({ severity: sev, sort: 'updated_desc', range: data.meta.range })
          }
        />
      </div>

      {/* ROW 4: Flat Venn Diagram (Dynamic) + Prioritized Report (Fixed Monthly) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs flex flex-col">
          <div className="mb-1">
            <h2 className="text-sm font-bold text-slate-900">
              重点漏洞三维度交叉分析 (Highlighted Vulnerabilities)
            </h2>
            <p className="text-[11px] text-slate-400">
              {data.meta.dynamicLabel}（{data.meta.dynamicStartDate} ~ {data.meta.endDate}）· 随时间维度联动
            </p>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <VennDiagram
              data={data.venn}
              onSelectRegion={(regionKey) =>
                onDrillDown({ venn_region: regionKey, range: data.meta.range })
              }
            />
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between mb-2.5">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  优先处置高危漏洞态势表 (Prioritized Vulnerabilities Report)
                </h2>
                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold font-mono">
                  {data.meta.calendarMonth} 固定月报
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                按自然月固定（{data.meta.monthStart} ~ {data.meta.endDate}）· 综合 CISA KEV、PoC/Nuclei、CVSS 与 EPSS 排序
              </p>
            </div>
            <button
              onClick={() => onDrillDown({ has_public_exploit: true, range: 'month' })}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer shrink-0"
            >
              查看全部 <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-2 pr-2.5">CVE ID</th>
                  <th className="py-2 px-2">漏洞名称与组件</th>
                  <th className="py-2 px-2 text-center">等级</th>
                  <th className="py-2 px-2">EPSS</th>
                  <th className="py-2 pl-2 text-right">利用成熟度</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {data.priorityReport.map((item) => (
                  <tr
                    key={item.cve_id}
                    onClick={() => onOpenDetail(item.cve_id)}
                    className="hover:bg-indigo-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-2 pr-2.5 whitespace-nowrap">
                      <span className="font-mono font-semibold text-indigo-600 hover:underline">
                        {item.cve_id}
                      </span>
                    </td>
                    <td className="py-2 px-2 max-w-[270px]">
                      <div className="truncate font-medium text-slate-800" title={item.title}>
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                        <span>{item.vendor}</span>
                        <span>·</span>
                        <span>{item.product}</span>
                        {item.is_kev === 1 && <KevBadge />}
                      </div>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <SeverityBadge severity={item.severity} compact />
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap font-mono font-semibold text-slate-700">
                      {(item.epss_score * 100).toFixed(1)}%
                    </td>
                    <td className="py-2 pl-2 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          item.exploit_maturity === 'Exploited in Wild'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : item.exploit_maturity === 'Weaponized / Nuclei'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {item.exploit_maturity === 'Exploited in Wild'
                          ? '在野活跃利用'
                          : item.exploit_maturity === 'Weaponized / Nuclei'
                          ? 'Nuclei / 武器化'
                          : '公开 PoC'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ROW 5: Balanced 4-Column Multi-Metric Dimension Donut Grid (Zero Whitespace!) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: CVSS V3 */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-bold text-slate-900">CVSS V3 评分分布</h3>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-mono">
              CVSS 3.1
            </span>
          </div>
          <EChartBox option={cvssV3Option} height={240} />
        </div>

        {/* Card 2: CVSS V2 */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-bold text-slate-900">CVSS V2 评分分布</h3>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-mono">
              CVSS 2.0
            </span>
          </div>
          <EChartBox option={cvssV2Option} height={240} />
        </div>

        {/* Card 3: EPSS / PoC Chain Switchable */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-bold text-slate-900">
              {card3Dim === 'epss' ? 'EPSS 利用概率' : 'PoC 证据链层级'}
            </h3>
            <div className="flex bg-slate-100 p-0.5 rounded-md text-[10px] font-semibold">
              <button
                onClick={() => setCard3Dim('epss')}
                className={`px-1.5 py-0.5 rounded cursor-pointer ${
                  card3Dim === 'epss' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-500'
                }`}
              >
                EPSS
              </button>
              <button
                onClick={() => setCard3Dim('pocChain')}
                className={`px-1.5 py-0.5 rounded cursor-pointer ${
                  card3Dim === 'pocChain' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-500'
                }`}
              >
                PoC 链
              </button>
            </div>
          </div>
          <EChartBox option={card3Option} height={240} />
        </div>

        {/* Card 4: Severity / Ecosystem / CWE Switchable */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-bold text-slate-900">
              {card4Dim === 'severity'
                ? '漏洞等级扇形分布'
                : card4Dim === 'ecosystem'
                ? 'OSV 生态分布'
                : 'CWE 类型 Top 7'}
            </h3>
            <div className="flex bg-slate-100 p-0.5 rounded-md text-[10px] font-semibold">
              {(
                [
                  { id: 'severity', label: '等级' },
                  { id: 'ecosystem', label: '生态' },
                  { id: 'cweTop', label: 'CWE' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setCard4Dim(t.id)}
                  className={`px-1.5 py-0.5 rounded cursor-pointer ${
                    card4Dim === t.id ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <EChartBox
            option={card4Option}
            height={240}
            onChartClick={(params) => {
              if (card4Dim === 'severity' && params?.data?.key) {
                onDrillDown({ severity: params.data.key, range: data.meta.range });
              }
            }}
          />
        </div>
      </div>
    </div>
  );
};
