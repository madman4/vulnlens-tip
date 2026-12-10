import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Database,
  Edit3,
  ExternalLink,
  GitBranch,
  KeyRound,
  Plus,
  Power,
  RefreshCw,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  createSyncSource,
  deleteSyncSource,
  fetchSyncSources,
  triggerSyncSource,
  updateSyncSource,
} from '../api';
import type { SyncLog, SyncSource } from '../types';
import { safeExternalUrl } from '../utils/safeUrl';

const SYNC_METHODS = [
  'Git 增量同步',
  '静态 JSON 直链',
  '静态 CSV 直链',
  '每日 CSV.GZ 直链',
  '静态 ZIP / JSON 直链',
  'REST API (自定义 Header)',
];

const EMPTY_FORM = {
  name: '',
  category: '自定义威胁源',
  sync_method: '静态 JSON 直链',
  source_url: '',
  cron_expr: '0 2 * * *',
  enabled: true,
  description: '',
};

export const SyncCenterView: React.FC = () => {
  const [sources, setSources] = useState<SyncSource[]>([]);
  const [logs, setLogs] = useState<SyncLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadData = () => {
    fetchSyncSources()
      .then((res) => {
        setSources(res.sources);
        setLogs(res.logs || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSync = async (id: string) => {
    setSyncingId(id);
    setToast(null);
    try {
      const res = await triggerSyncSource(id);
      setSources(res.sources);
      setLogs(res.logs || []);
      setToast(
        id === 'all'
          ? `已完成全部已启用数据源的增量同步校验（${new Date(res.syncedAt).toLocaleTimeString()}）`
          : `已完成数据源 [${id}] 同步校验（${new Date(res.syncedAt).toLocaleTimeString()}）`
      );
    } catch (e: any) {
      setToast(`同步异常：${e.message}`);
    } finally {
      setSyncingId(null);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (src: SyncSource) => {
    setEditingId(src.id);
    setForm({
      name: src.name,
      category: src.category,
      sync_method: src.sync_method,
      source_url: src.source_url,
      cron_expr: src.cron_expr || '0 2 * * *',
      enabled: src.enabled,
      description: src.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.source_url.trim()) return;
    if (editingId) {
      await updateSyncSource(editingId, form);
      setToast(`已更新数据源配置：${form.name}`);
    } else {
      await createSyncSource(form);
      setToast(`已新增自定义数据源：${form.name}`);
    }
    setModalOpen(false);
    loadData();
  };

  const handleToggle = async (src: SyncSource) => {
    await updateSyncSource(src.id, { enabled: !src.enabled });
    loadData();
  };

  const handleDelete = async (src: SyncSource) => {
    if (!window.confirm(`确认删除数据源「${src.name}」吗？`)) return;
    await deleteSyncSource(src.id);
    setToast(`已删除数据源：${src.name}`);
    loadData();
  };

  return (
    <div className="space-y-5">
      {/* Architecture Banner */}
      <div className="rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-slate-900 text-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-medium">
              <KeyRound className="w-3.5 h-3.5" />
              PostgreSQL 16 持久化 · 零 API Key · 支持自定义数据源维护
            </div>
            <h2 className="text-lg font-bold">多源漏洞情报配置与增量同步中心</h2>
            <p className="text-xs text-indigo-100/90 leading-relaxed">
              支持维护 Git 仓库、静态 JSON/CSV 直链及自定义威胁情报源；配置 Cron 定时调度周期、启停状态，并通过 CVE-ID 主键自动入库 PostgreSQL。
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-indigo-500/80 hover:bg-indigo-500 text-white text-xs font-bold border border-white/20 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              新增数据源
            </button>
            <button
              disabled={syncingId !== null}
              onClick={() => handleSync('all')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${syncingId === 'all' ? 'animate-spin' : ''}`} />
              {syncingId === 'all' ? '正在执行增量同步...' : '立即全量同步'}
            </button>
          </div>
        </div>
        {toast && (
          <div className="mt-4 px-3.5 py-2 rounded-lg bg-white/15 text-xs font-medium flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-300" />
            {toast}
          </div>
        )}
      </div>

      {/* Sources Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 bg-white rounded-xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sources.map((src) => (
            <div
              key={src.id}
              className={`bg-white rounded-xl border p-5 shadow-2xs flex flex-col justify-between gap-4 transition-all ${
                src.enabled ? 'border-slate-200/80 hover:border-indigo-300' : 'border-slate-200/60 opacity-65 bg-slate-50/50'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                        {src.category}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono">
                        <Clock className="w-2.5 h-2.5" /> {src.cron_expr || '0 2 * * *'}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-1.5">{src.name}</h3>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      !src.enabled
                        ? 'bg-slate-200 text-slate-500'
                        : src.status === 'SYNCED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {!src.enabled ? '已停用' : src.status === 'SYNCED' ? '已同步' : '本地缓存'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{src.description}</p>
                <div className="text-[11px] font-mono text-slate-400 truncate" title={src.source_url}>
                  {src.source_url}
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 flex items-center gap-1">
                    <GitBranch className="w-3.5 h-3.5" /> {src.sync_method}
                  </span>
                  <span className="font-mono font-bold text-slate-800 flex items-center gap-1">
                    <Database className="w-3.5 h-3.5 text-indigo-500" />
                    {(src.record_count || 0).toLocaleString()} 条
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    {src.last_sync_at ? new Date(src.last_sync_at).toLocaleString() : '尚未同步'}
                  </span>
                  <div className="flex items-center gap-2">
                    {safeExternalUrl(src.source_url) && (
                      <a
                        href={safeExternalUrl(src.source_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 text-slate-400 hover:text-indigo-600"
                        title="打开源站"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      onClick={() => handleToggle(src)}
                      className={`p-1 cursor-pointer ${src.enabled ? 'text-emerald-600 hover:text-slate-500' : 'text-slate-400 hover:text-emerald-600'}`}
                      title={src.enabled ? '停用' : '启用'}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => openEdit(src)}
                      className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                      title="编辑配置"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(src)}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="删除数据源"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      disabled={syncingId !== null || !src.enabled}
                      onClick={() => handleSync(src.id)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold cursor-pointer disabled:opacity-40"
                    >
                      <RefreshCw className={`w-3 h-3 ${syncingId === src.id ? 'animate-spin' : ''}`} />
                      同步
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sync Execution Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">同步执行审计日志 (PostgreSQL sync_logs)</h3>
          <span className="text-xs text-slate-400">最近 20 条记录</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-5">数据源 ID</th>
                <th className="py-2.5 px-3">状态</th>
                <th className="py-2.5 px-3">拉取 / 匹配</th>
                <th className="py-2.5 px-3">耗时</th>
                <th className="py-2.5 px-3">执行说明</th>
                <th className="py-2.5 px-5 text-right">时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    点击上方「立即全量同步」即可记录实时入库审计日志
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 px-5 font-mono font-semibold text-indigo-700">{l.source_id}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          l.status === 'SUCCESS'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">
                      {l.fetched_count} / {l.matched_count}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-500">{l.duration_ms}ms</td>
                    <td className="py-2.5 px-3 text-slate-600 max-w-md truncate">{l.message}</td>
                    <td className="py-2.5 px-5 text-right font-mono text-slate-400">
                      {new Date(l.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Data Source Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingId ? '编辑数据源配置' : '新增自定义漏洞数据源'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">数据源名称 *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="如：CNVD 国家漏洞库 / 内部资产情报"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">分类标签</label>
                  <input
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">同步方式</label>
                  <select
                    value={form.sync_method}
                    onChange={(e) => setForm({ ...form, sync_method: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-indigo-500"
                  >
                    {SYNC_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cron 调度表达式</label>
                  <input
                    value={form.cron_expr}
                    onChange={(e) => setForm({ ...form, cron_expr: e.target.value })}
                    placeholder="0 2 * * *"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">数据源地址 (Git / HTTP URL) *</label>
                <input
                  required
                  value={form.source_url}
                  onChange={(e) => setForm({ ...form, source_url: e.target.value })}
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">功能说明</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="说明该源提供的数据字段及关联方式..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.enabled}
                    onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                    className="rounded text-indigo-600"
                  />
                  <span className="font-medium text-slate-700">启用定时自动同步</span>
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
                  >
                    保存配置
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
