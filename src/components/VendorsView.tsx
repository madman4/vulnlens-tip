import React, { useEffect, useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { Building2, ChevronRight, LayoutGrid, ShieldAlert, Table2 } from 'lucide-react';
import { fetchVendors } from '../api';
import type { VendorSummary } from '../types';
import { EChartBox } from './EChartBox';

interface VendorsViewProps {
  onSelectVendor: (vendor: string) => void;
}

type TreemapMetric = 'total' | 'highCrit' | 'kev' | 'exploitable';

function getRiskColor(v: VendorSummary): string {
  const highRatio = v.total > 0 ? (v.critical + v.high) / v.total : 0;
  const cvss = v.avgCvss ?? 0;
  if (v.kev >= 20 || (v.critical >= 50 && highRatio >= 0.45) || cvss >= 8.2) return '#B91C1C'; // 极高风险深红
  if (v.kev >= 5 || highRatio >= 0.42 || cvss >= 7.5) return '#DC2626'; // 高危红
  if (v.kev >= 1 || highRatio >= 0.32 || cvss >= 6.8) return '#EA580C'; // 橙红
  if (highRatio >= 0.22 || cvss >= 6.0) return '#D97706'; // 琥珀橙
  if (highRatio >= 0.14) return '#2563EB'; // 蓝
  return '#4F46E5'; // 靛蓝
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
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'treemap' | 'table'>('treemap');
  const [metric, setMetric] = useState<TreemapMetric>('total');

  useEffect(() => {
    fetchVendors()
      .then((res) => {
        setVendors(res.vendors);
        setEcosystems(res.ecosystems);
      })
      .finally(() => setLoading(false));
  }, []);

  const treemapOption = useMemo<EChartsOption>(() => {
    const metricLabelMap: Record<TreemapMetric, string> = {
      total: '漏洞总数',
      highCrit: '超危+高危',
      kev: 'CISA KEV 在野利用',
      exploitable: '含公开 PoC',
    };

    const items = vendors
      .map((v) => {
        const val =
          metric === 'total'
            ? v.total
            : metric === 'highCrit'
            ? v.critical + v.high
            : metric === 'kev'
            ? v.kev
            : v.exploitable;
        return {
          name: v.vendor,
          value: val,
          vendor: v.vendor,
          raw: v,
          itemStyle: {
            color: getRiskColor(v),
            borderColor: '#FFFFFF',
            borderWidth: 2,
            gapWidth: 2,
            borderRadius: 6,
          },
        };
      })
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(15, 23, 42, 0.96)',
        borderColor: 'rgba(148, 163, 184, 0.25)',
        borderWidth: 1,
        padding: [10, 14],
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (params: any) => {
          const v: VendorSummary | undefined = params?.data?.raw;
          if (!v) return '';
          const highRatio = v.total > 0 ? (((v.critical + v.high) / v.total) * 100).toFixed(1) : '0.0';
          return `
            <div style="min-width:210px;line-height:1.6">
              <div style="font-weight:700;font-size:13px;color:#FFFFFF;margin-bottom:6px;display:flex;justify-content:space-between;gap:12px;">
                <span>${escapeHtml(v.vendor)}</span>
                <span style="color:#A5B4FC;font-family:monospace;">${metricLabelMap[metric]}: ${Number(params.value).toLocaleString()}</span>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px 14px;font-size:11px;color:#CBD5E1;">
                <span>漏洞总数：<b style="color:#fff;font-family:monospace;">${v.total.toLocaleString()}</b></span>
                <span>高/超危占比：<b style="color:#FDBA74;font-family:monospace;">${highRatio}%</b></span>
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
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          roam: false,
          nodeClick: false,
          breadcrumb: { show: false },
          visibleMin: 280,
          label: {
            show: true,
            position: 'insideTopLeft',
            padding: [8, 10],
            formatter: (params: any) => {
              const v: VendorSummary | undefined = params?.data?.raw;
              if (!v) return params.name;
              const num = Number(params.value || 0).toLocaleString();
              const kevTag = v.kev > 0 ? `  ·  KEV ${v.kev}` : '';
              return `{vendor|${v.vendor}}\n{num|${num}}{sub|${kevTag}}`;
            },
            rich: {
              vendor: {
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 700,
                lineHeight: 19,
              },
              num: {
                color: 'rgba(255,255,255,0.92)',
                fontSize: 12,
                fontWeight: 600,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                lineHeight: 18,
              },
              sub: {
                color: 'rgba(254,240,138,0.95)',
                fontSize: 10,
                fontWeight: 600,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              },
            },
          },
          itemStyle: {
            borderColor: '#FFFFFF',
            borderWidth: 2,
            gapWidth: 2,
          },
          emphasis: {
            itemStyle: {
              borderColor: '#0F172A',
              borderWidth: 2,
              shadowBlur: 12,
              shadowColor: 'rgba(15, 23, 42, 0.25)',
            },
          },
          data: items,
        },
      ],
    };
  }, [vendors, metric]);

  if (loading) {
    return <div className="h-64 bg-white rounded-xl border border-slate-200 animate-pulse" />;
  }

  return (
    <div className="space-y-4">
      {/* Ecosystem summary pills */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs">
        <h2 className="text-sm font-bold text-slate-900 mb-3">受影响技术生态分布 (OSV Ecosystem)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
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
      </div>

      {/* Vendor Risk Treemap / Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-600" />
              厂商漏洞风险排行榜 (Vendors Risk Leaderboard)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              面积代表漏洞规模，颜色深浅代表综合风险热度；直接点击任意色块即可下钻查看该厂商全部漏洞
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Metric switcher for Treemap */}
            {viewMode === 'treemap' && (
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
            )}

            {/* View mode switcher */}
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
          <div className="p-4 space-y-3">
            {/* Risk Heat Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 px-1">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold text-slate-600">风险热度图例：</span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#B91C1C]" /> 极高风险 (高频 KEV / 超危密集)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#DC2626]" /> 高危热区
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#EA580C]" /> 偏高风险
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" /> 中等风险
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#2563EB]" /> 常规风险
                </span>
              </div>
              <span className="text-slate-400">共展示 Top {vendors.length} 重点厂商 · 鼠标悬停查看完整指标</span>
            </div>

            <div className="cursor-pointer">
              <EChartBox
                option={treemapOption}
                height={540}
                onChartClick={(params) => {
                  const vendorName = params?.data?.vendor;
                  if (vendorName) onSelectVendor(vendorName);
                }}
              />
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
                  <th className="py-3 px-3 text-right">CISA KEV</th>
                  <th className="py-3 px-3 text-right">含公开 PoC</th>
                  <th className="py-3 px-3 text-right">平均 CVSS V3</th>
                  <th className="py-3 pl-3 pr-5 text-right">最近披露</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vendors.map((v) => (
                  <tr
                    key={v.vendor}
                    onClick={() => onSelectVendor(v.vendor)}
                    className="hover:bg-indigo-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 pl-5 pr-3 font-semibold text-slate-800 flex items-center gap-2">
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
