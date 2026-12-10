import React, { useEffect, useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { Building2, Calendar, ChevronRight, LayoutGrid, ShieldAlert, Table2 } from 'lucide-react';
import { fetchVendors, type VendorRiskSummary } from '../api';
import type { TimeRange, VendorSummary } from '../types';
import { EChartBox } from './EChartBox';

interface VendorsViewProps {
  onSelectVendor: (vendor: string) => void;
}

type TreemapMetric = 'total' | 'highCrit' | 'kev' | 'exploitable';
type VendorTimeMode = '' | TimeRange;

const TIME_MODES: Array<{ key: VendorTimeMode; label: string }> = [
  { key: '', label: '全部时间' },
  { key: 'day', label: '日' },
  { key: 'week', label: '周' },
  { key: 'month', label: '月' },
  { key: 'quarter', label: '季度' },
  { key: 'year', label: '年度' },
];

const YEARS_LIST = Array.from({ length: 2026 - 1999 + 1 }, (_, i) => 2026 - i);
const MONTHS_LIST = Array.from({ length: 12 }, (_, i) => 12 - i);
const QUARTERS_LIST = [
  { q: 4, label: 'Q4 (10~12月)', fromSuffix: '-10-01', toSuffix: '-12-31' },
  { q: 3, label: 'Q3 (07~09月)', fromSuffix: '-07-01', toSuffix: '-09-30' },
  { q: 2, label: 'Q2 (04~06月)', fromSuffix: '-04-01', toSuffix: '-06-30' },
  { q: 1, label: 'Q1 (01~03月)', fromSuffix: '-01-01', toSuffix: '-03-31' },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getMonthRange(year: number, month: number): { from: string; to: string } {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    from: `${year}-${pad2(month)}-01`,
    to: `${year}-${pad2(month)}-${pad2(lastDay)}`,
  };
}

interface WeekOption {
  key: string;
  from: string;
  to: string;
  label: string;
}

function buildWeeksForYear(year: number): WeekOption[] {
  const weeks: WeekOption[] = [];
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Dow = (jan4.getUTCDay() + 6) % 7;
  const start = new Date(jan4.getTime() - jan4Dow * 86400000);
  const maxDate = year === 2026 ? new Date(Date.UTC(2026, 11, 13)) : new Date(Date.UTC(year, 11, 31));

  let cur = start;
  let w = 1;
  while (cur <= maxDate && w <= 53) {
    const end = new Date(cur.getTime() + 6 * 86400000);
    const from = `${cur.getUTCFullYear()}-${pad2(cur.getUTCMonth() + 1)}-${pad2(cur.getUTCDate())}`;
    const to = `${end.getUTCFullYear()}-${pad2(end.getUTCMonth() + 1)}-${pad2(end.getUTCDate())}`;
    weeks.push({
      key: `${year}-W${pad2(w)}`,
      from,
      to,
      label: `第 ${w} 周 (${from.slice(5)} ~ ${to.slice(5)})`,
    });
    cur = new Date(cur.getTime() + 7 * 86400000);
    w += 1;
  }
  return weeks.reverse();
}

// Finviz iconic 7-step matte diverging palette (High-Risk Crimson -> Charcoal Neutral -> Low-Risk Green)
const FINVIZ_SCALE = [
  { color: '#F63538', label: '≥60%', desc: '极高危' },
  { color: '#BF4045', label: '48%', desc: '高危' },
  { color: '#8B444E', label: '38%', desc: '偏高' },
  { color: '#414554', label: '28%', desc: '中性' },
  { color: '#35764E', label: '18%', desc: '偏低' },
  { color: '#2F9E4F', label: '10%', desc: '低危' },
  { color: '#30CC5A', label: '<10%', desc: '极低' },
];

function getFinvizColor(highRatioPct: number): string {
  if (highRatioPct >= 60) return '#F63538';
  if (highRatioPct >= 48) return '#BF4045';
  if (highRatioPct >= 38) return '#8B444E';
  if (highRatioPct >= 28) return '#414554';
  if (highRatioPct >= 18) return '#35764E';
  if (highRatioPct >= 10) return '#2F9E4F';
  return '#30CC5A';
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const VendorsView: React.FC<VendorsViewProps> = ({ onSelectVendor }) => {
  const [vendors, setVendors] = useState<VendorSummary[]>([]);
  const [ecosystems, setEcosystems] = useState<Array<{ ecosystem: string; count: number }>>([]);
  const [summary, setSummary] = useState<VendorRiskSummary>({
    total: 0,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    kev: 0,
  });
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'treemap' | 'table'>('treemap');
  const [metric, setMetric] = useState<TreemapMetric>('total');
  const [hideUnknown, setHideUnknown] = useState(true);
  const [topN, setTopN] = useState<number>(60);

  // Time dimension state (All / Day / Week / Month / Quarter / Year)
  const [timeMode, setTimeMode] = useState<VendorTimeMode>('');
  const [selectedDay, setSelectedDay] = useState('2026-12-09');
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(12);
  const [selectedQuarter, setSelectedQuarter] = useState(4);
  const [selectedWeekKey, setSelectedWeekKey] = useState('2026-W50');

  const weeksInYear = useMemo(() => buildWeeksForYear(selectedYear), [selectedYear]);

  const activeDateRange = useMemo<{ from?: string; to?: string }>(() => {
    if (!timeMode) return {};
    if (timeMode === 'day') return { from: selectedDay, to: selectedDay };
    if (timeMode === 'week') {
      const picked = weeksInYear.find((w) => w.key === selectedWeekKey) || weeksInYear[0];
      return picked ? { from: picked.from, to: picked.to } : {};
    }
    if (timeMode === 'month') return getMonthRange(selectedYear, selectedMonth);
    if (timeMode === 'quarter') {
      const qObj = QUARTERS_LIST.find((q) => q.q === selectedQuarter) || QUARTERS_LIST[0];
      return { from: `${selectedYear}${qObj.fromSuffix}`, to: `${selectedYear}${qObj.toSuffix}` };
    }
    return { from: `${selectedYear}-01-01`, to: `${selectedYear}-12-31` };
  }, [timeMode, selectedDay, selectedYear, selectedMonth, selectedQuarter, selectedWeekKey, weeksInYear]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchVendors({
      date_from: activeDateRange.from,
      date_to: activeDateRange.to,
    })
      .then((res) => {
        if (!active) return;
        setVendors(res.vendors);
        setEcosystems(res.ecosystems);
        if (res.summary) setSummary(res.summary);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeDateRange.from, activeDateRange.to]);

  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      if (!hideUnknown) return true;
      const lower = v.vendor.trim().toLowerCase();
      return lower !== 'unknown' && lower !== 'n/a' && lower !== 'unspecified';
    });
  }, [vendors, hideUnknown]);

  const treemapOption = useMemo<EChartsOption>(() => {
    const metricLabelMap: Record<TreemapMetric, string> = {
      total: '漏洞总数',
      highCrit: '超危+高危',
      kev: 'CISA KEV 在野利用',
      exploitable: '含公开 PoC',
    };

    const items = filteredVendors
      .map((v) => {
        const val =
          metric === 'total'
            ? v.total
            : metric === 'highCrit'
            ? v.critical + v.high
            : metric === 'kev'
            ? v.kev
            : v.exploitable;
        const highRatioPct = v.total > 0 ? ((v.critical + v.high) / v.total) * 100 : 0;
        return {
          name: v.vendor,
          value: val,
          vendor: v.vendor,
          highRatioPct,
          raw: v,
          itemStyle: {
            color: getFinvizColor(highRatioPct),
            borderColor: '#1B1E26',
            borderWidth: 1.5,
            gapWidth: 1,
            borderRadius: 0,
          },
        };
      })
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, topN);

    return {
      backgroundColor: '#1B1E26',
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(18, 22, 31, 0.97)',
        borderColor: '#374151',
        borderWidth: 1,
        padding: [10, 14],
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (params: any) => {
          const v: VendorSummary | undefined = params?.data?.raw;
          if (!v) return '';
          const highRatio = v.total > 0 ? (((v.critical + v.high) / v.total) * 100).toFixed(1) : '0.0';
          return `
            <div style="min-width:220px;line-height:1.65">
              <div style="font-weight:700;font-size:13px;color:#FFFFFF;margin-bottom:6px;display:flex;justify-content:space-between;gap:14px;">
                <span>${escapeHtml(v.vendor)}</span>
                <span style="color:#93C5FD;font-family:monospace;">${metricLabelMap[metric]}: ${Number(params.value).toLocaleString()}</span>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px 14px;font-size:11px;color:#CBD5E1;">
                <span>漏洞总数：<b style="color:#fff;font-family:monospace;">${v.total.toLocaleString()}</b></span>
                <span>高/超危占比：<b style="color:${getFinvizColor(Number(highRatio))};font-family:monospace;">${highRatio}%</b></span>
                <span>超危 Critical：<b style="color:#FCA5A5;font-family:monospace;">${v.critical.toLocaleString()}</b></span>
                <span>高危 High：<b style="color:#FDBA74;font-family:monospace;">${v.high.toLocaleString()}</b></span>
                <span>CISA KEV：<b style="color:#FB7185;font-family:monospace;">${v.kev.toLocaleString()}</b></span>
                <span>含公开 PoC：<b style="color:#6EE7B7;font-family:monospace;">${v.exploitable.toLocaleString()}</b></span>
                <span>平均 CVSS V3：<b style="color:#E2E8F0;font-family:monospace;">${v.avgCvss?.toFixed(1) ?? '—'}</b></span>
                <span>最近披露：<b style="color:#94A3B8;font-family:monospace;">${escapeHtml(v.latestDate || '—')}</b></span>
              </div>
              <div style="margin-top:7px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.2);font-size:10px;color:#93C5FD;">
                点击色块直接下钻查看该厂商全部漏洞情报 →
              </div>
            </div>
          `;
        },
      },
      series: [
        {
          name: '厂商漏洞风险',
          type: 'treemap',
          left: 2,
          right: 2,
          top: 2,
          bottom: 2,
          roam: false,
          nodeClick: false,
          breadcrumb: { show: false },
          visibleMin: 260,
          label: {
            show: true,
            position: 'inside',
            align: 'center',
            verticalAlign: 'middle',
            overflow: 'truncate',
            formatter: (params: any) => {
              const v: VendorSummary | undefined = params?.data?.raw;
              if (!v) return params.name;
              const num = Number(params.value || 0).toLocaleString();
              const ratio = params?.data?.highRatioPct?.toFixed(1) ?? '0.0';
              return `{vendor|${v.vendor}}\n{num|${num}}  {pct|高危 ${ratio}%}`;
            },
            rich: {
              vendor: {
                color: '#FFFFFF',
                fontSize: 14,
                fontWeight: 800,
                lineHeight: 20,
                textShadowColor: 'rgba(0,0,0,0.45)',
                textShadowBlur: 2,
              },
              num: {
                color: 'rgba(255,255,255,0.94)',
                fontSize: 11,
                fontWeight: 700,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                lineHeight: 17,
              },
              pct: {
                color: 'rgba(255,255,255,0.78)',
                fontSize: 10,
                fontWeight: 600,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              },
            },
          },
          itemStyle: {
            borderColor: '#1B1E26',
            borderWidth: 1.5,
            gapWidth: 1,
          },
          emphasis: {
            itemStyle: {
              borderColor: '#F8FAFC',
              borderWidth: 2,
            },
          },
          data: items,
        },
      ],
    };
  }, [filteredVendors, metric, topN]);

  return (
    <div className="space-y-4">
      {/* Time Dimension Filter Bar (controls both OSV Ecosystem & Vendors Risk Map) */}
      <div className="bg-white rounded-xl border border-slate-200/80 px-4 py-3 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-500 font-semibold inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-600" /> 统计时间周期：
          </span>
          <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg">
            {TIME_MODES.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => setTimeMode(m.key)}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  timeMode === m.key
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {timeMode === 'day' && (
            <input
              type="date"
              min="1999-01-01"
              max="2026-12-31"
              value={selectedDay}
              onChange={(e) => e.target.value && setSelectedDay(e.target.value)}
              className="px-2.5 py-1 rounded-md border border-indigo-200 bg-indigo-50/50 text-indigo-800 font-mono font-semibold focus:outline-none focus:border-indigo-500"
            />
          )}

          {timeMode === 'week' && (
            <div className="inline-flex items-center gap-1.5">
              <select
                value={selectedYear}
                onChange={(e) => {
                  const yr = Number(e.target.value);
                  setSelectedYear(yr);
                  const w = buildWeeksForYear(yr)[0];
                  if (w) setSelectedWeekKey(w.key);
                }}
                className="px-2 py-1 rounded-md border border-indigo-200 bg-indigo-50/50 text-indigo-800 font-semibold"
              >
                {YEARS_LIST.map((y) => (
                  <option key={y} value={y}>{y} 年</option>
                ))}
              </select>
              <select
                value={selectedWeekKey}
                onChange={(e) => setSelectedWeekKey(e.target.value)}
                className="px-2.5 py-1 rounded-md border border-indigo-200 bg-indigo-50/50 text-indigo-800 font-mono font-semibold"
              >
                {weeksInYear.map((w) => (
                  <option key={w.key} value={w.key}>{w.label}</option>
                ))}
              </select>
            </div>
          )}

          {timeMode === 'month' && (
            <div className="inline-flex items-center gap-1.5">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-2 py-1 rounded-md border border-indigo-200 bg-indigo-50/50 text-indigo-800 font-semibold"
              >
                {YEARS_LIST.map((y) => (
                  <option key={y} value={y}>{y} 年</option>
                ))}
              </select>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="px-2.5 py-1 rounded-md border border-indigo-200 bg-indigo-50/50 text-indigo-800 font-semibold"
              >
                {MONTHS_LIST.map((m) => (
                  <option key={m} value={m}>{pad2(m)} 月</option>
                ))}
              </select>
            </div>
          )}

          {timeMode === 'quarter' && (
            <div className="inline-flex items-center gap-1.5">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-2 py-1 rounded-md border border-indigo-200 bg-indigo-50/50 text-indigo-800 font-semibold"
              >
                {YEARS_LIST.map((y) => (
                  <option key={y} value={y}>{y} 年</option>
                ))}
              </select>
              <select
                value={selectedQuarter}
                onChange={(e) => setSelectedQuarter(Number(e.target.value))}
                className="px-2.5 py-1 rounded-md border border-indigo-200 bg-indigo-50/50 text-indigo-800 font-semibold"
              >
                {QUARTERS_LIST.map((q) => (
                  <option key={q.q} value={q.q}>{q.label}</option>
                ))}
              </select>
            </div>
          )}

          {timeMode === 'year' && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-2.5 py-1 rounded-md border border-indigo-200 bg-indigo-50/50 text-indigo-800 font-semibold"
            >
              {YEARS_LIST.map((y) => (
                <option key={y} value={y}>{y} 年度</option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center gap-1.5">
              <span className="text-slate-500">漏洞总数</span>
              <span className="font-mono font-extrabold text-slate-900">{summary.total.toLocaleString()}</span>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-red-50/80 border border-red-200/70 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
              <span className="text-red-700 font-medium">超危</span>
              <span className="font-mono font-bold text-red-700">{summary.critical.toLocaleString()}</span>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-orange-50/80 border border-orange-200/70 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
              <span className="text-orange-700 font-medium">高危</span>
              <span className="font-mono font-bold text-orange-700">{summary.high.toLocaleString()}</span>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-amber-50/80 border border-amber-200/70 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span className="text-amber-700 font-medium">中危</span>
              <span className="font-mono font-bold text-amber-700">{summary.medium.toLocaleString()}</span>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-sky-50/80 border border-sky-200/70 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
              <span className="text-sky-700 font-medium">低危</span>
              <span className="font-mono font-bold text-sky-700">{summary.low.toLocaleString()}</span>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-rose-50/80 border border-rose-200/70 flex items-center gap-1.5">
              <ShieldAlert className="w-3 h-3 text-rose-600" />
              <span className="text-rose-700 font-medium">KEV</span>
              <span className="font-mono font-bold text-rose-700">{summary.kev.toLocaleString()}</span>
            </div>
          </div>

          {activeDateRange.from && activeDateRange.to ? (
            <span className="px-2 py-1 rounded-md bg-indigo-50 text-indigo-700 font-mono font-semibold">
              {activeDateRange.from === activeDateRange.to ? activeDateRange.from : `${activeDateRange.from} ~ ${activeDateRange.to}`}
            </span>
          ) : (
            <span className="px-2 py-1 rounded-md bg-slate-100 text-slate-500 font-mono">
              1999 ~ 2026
            </span>
          )}
        </div>
      </div>

      {/* Ecosystem summary pills */}
      <div className={`bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs transition-opacity ${loading ? 'opacity-60' : ''}`}>
        <h2 className="text-sm font-bold text-slate-900 mb-3">受影响技术生态分布 (OSV Ecosystem)</h2>
        {ecosystems.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">当前所选时间范围内暂无生态统计数据</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-2.5">
            {ecosystems.map((e) => (
              <div
                key={e.ecosystem}
                className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 text-center"
              >
                <div className="text-base font-bold text-slate-900 font-mono">{e.count.toLocaleString()}</div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate" title={e.ecosystem}>
                  {e.ecosystem}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Vendor Risk Finviz-Style Treemap / Table */}
      <div className={`bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-600" />
              厂商漏洞风险热力图 (Vendors Risk Map)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              参考 Finviz 热力色阶：面积 = 漏洞规模，颜色 = 高/超危占比（红高危 → 灰中性 → 绿低危），点击色块直达该厂商漏洞
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hideUnknown}
                onChange={(e) => setHideUnknown(e.target.checked)}
                className="accent-indigo-600"
              />
              隐藏 Unknown
            </label>

            {viewMode === 'treemap' && (
              <>
                <select
                  value={topN}
                  onChange={(e) => setTopN(Number(e.target.value))}
                  className="px-2 py-1 border border-slate-200 rounded-lg bg-white text-[11px] font-semibold text-slate-600"
                >
                  <option value={40}>Top 40</option>
                  <option value={60}>Top 60</option>
                  <option value={100}>Top 100</option>
                </select>

                <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold">
                  {[
                    { id: 'total', label: '按漏洞总数' },
                    { id: 'highCrit', label: '按超/高危' },
                    { id: 'kev', label: '按 KEV 在野' },
                    { id: 'exploitable', label: '按公开 PoC' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMetric(m.id as TreemapMetric)}
                      className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                        metric === m.id
                          ? 'bg-white text-indigo-700 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold">
              <button
                onClick={() => setViewMode('treemap')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  viewMode === 'treemap'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <LayoutGrid className="w-3 h-3" /> 矩形树图
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Table2 className="w-3 h-3" /> 列表
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'treemap' ? (
          <div className="bg-[#1B1E26] p-2.5 space-y-2">
            {filteredVendors.length === 0 ? (
              <div className="h-[400px] flex items-center justify-center text-slate-400 text-xs">
                当前时间范围内暂无符合条件的厂商漏洞数据
              </div>
            ) : (
              <div className="cursor-pointer overflow-hidden rounded-md">
                <EChartBox
                  option={treemapOption}
                  height={560}
                  onChartClick={(params) => {
                    const vendorName = params?.data?.vendor;
                    if (vendorName) onSelectVendor(vendorName);
                  }}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-0.5 text-[11px] text-slate-400">
              <span>
                展示 Top {Math.min(topN, filteredVendors.length)} 重点厂商
                {hideUnknown ? '（已隐藏 Unknown 未归属厂商）' : ''} · 悬停查看完整风险指标，点击色块直达漏洞列表
              </span>
              <div className="inline-flex items-center gap-1">
                <span className="text-[10px] text-slate-400 mr-1">高/超危占比色阶：</span>
                {FINVIZ_SCALE.map((s) => (
                  <span
                    key={s.label}
                    title={`${s.desc} (高/超危占比 ${s.label})`}
                    style={{ backgroundColor: s.color }}
                    className="px-2 py-0.5 text-[10px] font-mono font-bold text-white rounded-[2px] min-w-[38px] text-center"
                  >
                    {s.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-3 pl-5 pr-3">厂商名称</th>
                  <th className="py-3 px-3 text-right">漏洞总数</th>
                  <th className="py-3 px-3 text-right">超危 (Critical)</th>
                  <th className="py-3 px-3 text-right">高危 (High)</th>
                  <th className="py-3 px-3 text-right">高/超危占比</th>
                  <th className="py-3 px-3 text-right">CISA KEV</th>
                  <th className="py-3 px-3 text-right">含公开 PoC</th>
                  <th className="py-3 px-3 text-right">平均 CVSS V3</th>
                  <th className="py-3 pl-3 pr-5 text-right">最近披露</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVendors.slice(0, 100).map((v) => {
                  const highRatio = v.total > 0 ? ((v.critical + v.high) / v.total) * 100 : 0;
                  return (
                    <tr
                      key={v.vendor}
                      onClick={() => onSelectVendor(v.vendor)}
                      className="hover:bg-indigo-50/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 pl-5 pr-3 font-semibold text-slate-800 flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                          style={{ backgroundColor: getFinvizColor(highRatio) }}
                        />
                        <span>{v.vendor}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                        {v.total.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-red-600">
                        {v.critical.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-orange-600">
                        {v.high.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-slate-700">
                        {highRatio.toFixed(1)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        {v.kev > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">
                            <ShieldAlert className="w-3 h-3" /> {v.kev}
                          </span>
                        ) : (
                          <span className="text-slate-300">0</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-emerald-700 font-semibold">
                        {v.exploitable.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-slate-700">
                        {v.avgCvss?.toFixed(1) ?? '—'}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right font-mono text-slate-500">{v.latestDate}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
