import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Terminal,
  Wrench,
  Globe,
} from 'lucide-react';
import { fetchVulnerabilities } from '../api';
import type { Severity, VulnFilterState, VulnerabilityItem } from '../types';
import { KevBadge, SeverityBadge } from './SeverityBadge';

interface VulnLibraryViewProps {
  filters: VulnFilterState;
  onChangeFilters: (next: VulnFilterState) => void;
  onOpenDetail: (cveId: string) => void;
  mode?: 'all' | 'exploits';
}

const SEVERITIES: Array<{ key: Severity; label: string }> = [
  { key: 'CRITICAL', label: '超危' },
  { key: 'HIGH', label: '高危' },
  { key: 'MEDIUM', label: '中危' },
  { key: 'LOW', label: '低危' },
];

const ECOSYSTEMS = [
  'Web Application',
  'Network Device',
  'Container/Cloud',
  'Linux Kernel',
  'Maven',
  'npm',
  'PyPI',
  'Go',
];

const POC_SOURCES = [
  { value: 'CISA KEV', label: 'Tier 1: CISA KEV 在野利用' },
  { value: 'Nuclei', label: 'Tier 2: Nuclei 检测模板' },
  { value: 'Exploit-DB', label: 'Tier 2: Exploit-DB 验证利用' },
  { value: 'PoC-in-GitHub', label: 'Tier 3: PoC-in-GitHub' },
];

export const VulnLibraryView: React.FC<VulnLibraryViewProps> = ({
  filters,
  onChangeFilters,
  onOpenDetail,
  mode = 'all',
}) => {
  const [items, setItems] = useState<VulnerabilityItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [localQ, setLocalQ] = useState(filters.q || '');

  useEffect(() => {
    setLocalQ(filters.q || '');
  }, [filters.q]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const effectiveFilters: VulnFilterState =
      mode === 'exploits' ? { ...filters, has_public_exploit: true } : filters;

    fetchVulnerabilities(effectiveFilters)
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setTotal(res.total);
        setTotalPages(Math.max(1, res.totalPages));
      })
      .catch(() => {
        if (!active) return;
        setItems([]);
        setTotal(0);
        setTotalPages(1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters, mode]);

  const toggleSeverity = (sev: Severity) => {
    const current = (filters.severity || '').split(',').filter(Boolean);
    const next = current.includes(sev) ? current.filter((s) => s !== sev) : [...current, sev];
    onChangeFilters({ ...filters, severity: next.join(','), page: 1 });
  };

  const selectedSevs = (filters.severity || '').split(',').filter(Boolean);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeFilters({ ...filters, q: localQ.trim(), page: 1 });
  };

  const resetAll = () => {
    setLocalQ('');
    onChangeFilters({
      page: 1,
      pageSize: 15,
      sort: 'published_desc',
      has_public_exploit: mode === 'exploits' ? true : undefined,
    });
  };

  const hasActiveFilters = Boolean(
    filters.q ||
      filters.severity ||
      filters.is_kev ||
      (mode !== 'exploits' && filters.has_public_exploit) ||
      filters.is_remotely_exploitable ||
      filters.is_solvable ||
      filters.poc_source ||
      filters.ecosystem ||
      filters.vendor ||
      filters.cvss_min ||
      filters.venn_region
  );

  return (
    <div className="space-y-4">
      {/* Aliyun AVD Style Faceted Search & Filter Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={localQ}
              onChange={(e) => setLocalQ(e.target.value)}
              placeholder="输入 CVE-ID、AVD-ID、厂商、组件名、CWE 编号或漏洞关键词（如 Tomcat / Next.js / CWE-78）..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer"
          >
            立即检索
          </button>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重置筛选
            </button>
          )}
        </form>

        {/* Quick Multi-Facet Filters */}
        <div className="flex flex-wrap items-center gap-y-2.5 gap-x-4 pt-2 border-t border-slate-100 text-xs">
          {/* Severity pills */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-medium flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5" /> 等级:
            </span>
            {SEVERITIES.map((s) => {
              const active = selectedSevs.includes(s.key);
              return (
                <button
                  key={s.key}
                  onClick={() => toggleSeverity(s.key)}
                  className={`px-2.5 py-1 rounded-md font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          <div className="h-4 w-px bg-slate-200 hidden sm:block" />

          {/* Threat Intel toggles */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => onChangeFilters({ ...filters, is_kev: !filters.is_kev, page: 1 })}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium border transition-colors cursor-pointer ${
                filters.is_kev
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-rose-300'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              CISA KEV 在野
            </button>
            {mode !== 'exploits' && (
              <button
                onClick={() =>
                  onChangeFilters({
                    ...filters,
                    has_public_exploit: !filters.has_public_exploit,
                    page: 1,
                  })
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium border transition-colors cursor-pointer ${
                  filters.has_public_exploit
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                含公开 PoC
              </button>
            )}
            <button
              onClick={() =>
                onChangeFilters({
                  ...filters,
                  is_remotely_exploitable: !filters.is_remotely_exploitable,
                  page: 1,
                })
              }
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium border transition-colors cursor-pointer ${
                filters.is_remotely_exploitable
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              远程利用
            </button>
            <button
              onClick={() =>
                onChangeFilters({ ...filters, is_solvable: !filters.is_solvable, page: 1 })
              }
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium border transition-colors cursor-pointer ${
                filters.is_solvable
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              已有补丁
            </button>
          </div>

          <div className="h-4 w-px bg-slate-200 hidden lg:block" />

          {/* Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.poc_source || ''}
              onChange={(e) =>
                onChangeFilters({ ...filters, poc_source: e.target.value || undefined, page: 1 })
              }
              className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-indigo-500"
            >
              <option value="">全部 PoC 证据源</option>
              {POC_SOURCES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>

            <select
              value={filters.ecosystem || ''}
              onChange={(e) =>
                onChangeFilters({ ...filters, ecosystem: e.target.value || undefined, page: 1 })
              }
              className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-indigo-500"
            >
              <option value="">全部生态 (OSV)</option>
              {ECOSYSTEMS.map((eco) => (
                <option key={eco} value={eco}>
                  {eco}
                </option>
              ))}
            </select>

            <select
              value={filters.sort || 'published_desc'}
              onChange={(e) => onChangeFilters({ ...filters, sort: e.target.value, page: 1 })}
              className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-indigo-500"
            >
              <option value="published_desc">按披露日期最新</option>
              <option value="updated_desc">按更新日期最新</option>
              <option value="cvss_desc">按 CVSS V3 评分降序</option>
              <option value="epss_desc">按 EPSS 利用概率降序</option>
            </select>
          </div>
        </div>

        {/* Active context chips (Vendor / Venn Region) */}
        {(filters.vendor || filters.venn_region) && (
          <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
            {filters.vendor && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-medium">
                厂商筛选：{filters.vendor}
                <button
                  onClick={() => onChangeFilters({ ...filters, vendor: undefined, page: 1 })}
                  className="hover:text-indigo-900 font-bold cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}
            {filters.venn_region && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 font-medium">
                <Sparkles className="w-3 h-3" />
                韦恩图下钻区域：{filters.venn_region}
                <button
                  onClick={() => onChangeFilters({ ...filters, venn_region: undefined, page: 1 })}
                  className="hover:text-purple-900 font-bold cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Results Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            共检索到 <b className="text-slate-900 font-semibold">{total.toLocaleString()}</b> 条漏洞情报
          </span>
          <span>点击任意行查看 OSV 版本区间与分层 PoC 证据链</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 pl-5 pr-3">CVE / AVD 编号</th>
                <th className="py-3 px-3">漏洞名称与受影响组件</th>
                <th className="py-3 px-3">等级</th>
                <th className="py-3 px-3">CVSS V3 / V2</th>
                <th className="py-3 px-3">EPSS 概率</th>
                <th className="py-3 px-3">威胁与 PoC 证据</th>
                <th className="py-3 pl-3 pr-5 text-right">披露 / 更新</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td colSpan={7} className="py-4 px-5">
                      <div className="h-4 bg-slate-100 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    未找到符合当前筛选条件的漏洞记录，请尝试放宽筛选条件。
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr
                    key={item.cve_id}
                    onClick={() => onOpenDetail(item.cve_id)}
                    className="hover:bg-indigo-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-3 whitespace-nowrap align-top">
                      <div className="font-mono font-bold text-indigo-600">{item.cve_id}</div>
                      <div className="font-mono text-[11px] text-slate-400 mt-0.5">{item.avd_id}</div>
                    </td>
                    <td className="py-3.5 px-3 max-w-[360px] align-top">
                      <div className="font-semibold text-slate-800 line-clamp-1" title={item.title}>
                        {item.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-500">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          {item.vendor} · {item.product}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                          {item.ecosystem}
                        </span>
                        {item.cwe_id && (
                          <span className="font-mono text-slate-400">{item.cwe_id}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap align-top">
                      <SeverityBadge severity={item.severity} />
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap align-top">
                      <div className="font-mono font-bold text-slate-800">
                        {item.cvss_v3_score != null ? item.cvss_v3_score.toFixed(1) : '—'}
                        <span className="text-[10px] text-slate-400 font-normal ml-1">V3</span>
                      </div>
                      <div className="font-mono text-[11px] text-slate-400 mt-0.5">
                        {item.cvss_v2_score != null ? item.cvss_v2_score.toFixed(1) : '—'}
                        <span className="text-[10px] ml-1">V2</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap align-top">
                      <div className="w-24">
                        <div className="flex items-center justify-between font-mono text-[11px] font-semibold text-slate-700 mb-1">
                          <span>{(item.epss_score * 100).toFixed(1)}%</span>
                          <span className="text-slate-400 font-normal">
                            P{Math.round(item.epss_percentile * 100)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              item.epss_score >= 0.7
                                ? 'bg-red-500'
                                : item.epss_score >= 0.3
                                ? 'bg-amber-500'
                                : 'bg-indigo-500'
                            }`}
                            style={{ width: `${Math.max(4, Math.round(item.epss_score * 100))}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 align-top">
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {item.is_kev === 1 && <KevBadge />}
                        {item.sources.includes('Nuclei Templates') && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                            Nuclei
                          </span>
                        )}
                        {item.sources.includes('Exploit-DB') && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            Exploit-DB
                          </span>
                        )}
                        {item.sources.includes('PoC-in-GitHub') && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            GitHub PoC
                          </span>
                        )}
                        {item.poc_count === 0 && (
                          <span className="text-[11px] text-slate-400">暂无公开利用</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap align-top font-mono text-[11px]">
                      <div className="text-slate-700">{item.published_date}</div>
                      <div className="text-slate-400 mt-0.5">更 {item.updated_date}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <span>
            第 <b>{filters.page || 1}</b> / {totalPages} 页
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={(filters.page || 1) <= 1}
              onClick={() => onChangeFilters({ ...filters, page: (filters.page || 1) - 1 })}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> 上一页
            </button>
            <button
              disabled={(filters.page || 1) >= totalPages}
              onClick={() => onChangeFilters({ ...filters, page: (filters.page || 1) + 1 })}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              下一页 <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
