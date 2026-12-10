import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';

interface EChartBoxProps {
  option: EChartsOption;
  height?: number | string;
  className?: string;
  onChartClick?: (params: any) => void;
  onDataZoomChange?: (startPct: number, endPct: number) => void;
}

export const EChartBox: React.FC<EChartBoxProps> = ({
  option,
  height = 280,
  className = '',
  onChartClick,
  onDataZoomChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, { renderer: 'svg' });
    chartRef.current = chart;

    const observer = new ResizeObserver(() => {
      chart.resize();
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.setOption(option, { notMerge: true });
  }, [option]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !onChartClick) return;
    chart.off('click');
    chart.on('click', onChartClick);
    return () => {
      chart.off('click');
    };
  }, [onChartClick]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !onDataZoomChange) return;
    const handler = (params: any) => {
      const batch = params?.batch?.[0];
      const start = typeof batch?.start === 'number' ? batch.start : typeof params?.start === 'number' ? params.start : 0;
      const end = typeof batch?.end === 'number' ? batch.end : typeof params?.end === 'number' ? params.end : 100;
      onDataZoomChange(start, end);
    };
    chart.off('datazoom');
    chart.on('datazoom', handler);
    return () => {
      chart.off('datazoom');
    };
  }, [onDataZoomChange]);

  return (
    <div
      ref={containerRef}
      style={{ height: typeof height === 'number' ? `${height}px` : height, width: '100%' }}
      className={className}
    />
  );
};
