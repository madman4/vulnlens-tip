import React, { useState } from 'react';
import type { DashboardData } from '../types';

interface VennDiagramProps {
  data: DashboardData['venn'];
  onSelectRegion: (regionKey: string, label: string) => void;
}

const REGION_LABELS: Record<string, string> = {
  onlySolvable: '仅已有修复方案',
  onlyExploit: '仅含公开 PoC/Exploit',
  onlyRemote: '仅支持远程利用',
  solvableAndExploit: '可修复 + 公开利用',
  solvableAndRemote: '可修复 + 远程利用',
  exploitAndRemote: '公开利用 + 远程利用',
  allThree: '极高优先：可修复 + 公开利用 + 远程利用',
};

export const VennDiagram: React.FC<VennDiagramProps> = ({ data, onSelectRegion }) => {
  const [hovered, setHovered] = useState<string | null>(null);

  const regions = [
    { key: 'onlySolvable', x: 146, y: 114, val: data.onlySolvable },
    { key: 'onlyExploit', x: 294, y: 114, val: data.onlyExploit },
    { key: 'onlyRemote', x: 220, y: 238, val: data.onlyRemote },
    { key: 'solvableAndExploit', x: 220, y: 108, val: data.solvableAndExploit },
    { key: 'solvableAndRemote', x: 176, y: 178, val: data.solvableAndRemote },
    { key: 'exploitAndRemote', x: 264, y: 178, val: data.exploitAndRemote },
    { key: 'allThree', x: 220, y: 152, val: data.allThree },
  ];

  return (
    <div className="flex flex-col items-center justify-center w-full select-none">
      <div className="relative w-full max-w-[420px]">
        <svg viewBox="0 0 440 288" className="w-full h-auto overflow-visible">
          {/* Pure Flat Overlapping Circles — Zero Shadows, Minimalist Opacity */}
          <circle cx="176" cy="120" r="74" fill="#EF4444" fillOpacity="0.34" />
          <circle cx="264" cy="120" r="74" fill="#10B981" fillOpacity="0.34" />
          <circle cx="220" cy="196" r="74" fill="#4F46E5" fillOpacity="0.34" />

          {/* Flat Outer Set Labels */}
          <text x="92" y="42" textAnchor="end" className="fill-slate-700 text-[12px] font-semibold">
            可修复 (Solvable)
          </text>
          <text x="92" y="57" textAnchor="end" className="fill-slate-400 text-[11px] font-mono">
            {data.totalSolvable.toLocaleString()}
          </text>

          <text x="348" y="42" textAnchor="start" className="fill-slate-700 text-[12px] font-semibold">
            公开利用 (Exploit)
          </text>
          <text x="348" y="57" textAnchor="start" className="fill-slate-400 text-[11px] font-mono">
            {data.totalExploit.toLocaleString()}
          </text>

          <text x="306" y="264" textAnchor="start" className="fill-slate-700 text-[12px] font-semibold">
            可远程利用 (Remote)
          </text>
          <text x="306" y="279" textAnchor="start" className="fill-slate-400 text-[11px] font-mono">
            {data.totalRemote.toLocaleString()}
          </text>

          {/* Flat Interactive Clickable Region Numbers */}
          {regions.map((r) => {
            const isHot = r.key === 'allThree';
            const isHover = hovered === r.key;
            return (
              <g
                key={r.key}
                transform={`translate(${r.x}, ${r.y})`}
                className="cursor-pointer"
                onMouseEnter={() => setHovered(r.key)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectRegion(r.key, REGION_LABELS[r.key])}
              >
                <rect
                  x={-24}
                  y={-12}
                  width={48}
                  height={24}
                  rx="6"
                  fill={isHover ? '#0F172A' : isHot ? '#312E81' : 'transparent'}
                  fillOpacity={isHover ? 0.88 : isHot ? 0.82 : 0}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`text-[12px] font-bold font-mono ${
                    isHot || isHover ? 'fill-white' : 'fill-slate-800'
                  }`}
                >
                  {r.val.toLocaleString()}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Flat Status Bar */}
      <div className="mt-1 h-6 flex items-center justify-center text-xs text-slate-500">
        {hovered ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
            点击下钻：{REGION_LABELS[hovered]}
          </span>
        ) : (
          <span className="text-[11px] text-slate-400">点击交集数字可直接下钻筛选对应漏洞</span>
        )}
      </div>
    </div>
  );
};
