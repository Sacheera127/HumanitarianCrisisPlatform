"use client";

import React, { useId } from "react";

export type GaugeTrend = "rising" | "falling" | "steady";
export type GaugeStatus = "major_flood" | "minor_flood" | "alert" | "normal";

export interface RiverGaugeThresholds {
  alert: number;
  minor: number;
  major: number;
  max?: number;
}

export interface RiverGaugeCardProps {
  riverName: string;
  gaugeName: string;
  currentLevel: number;
  unit?: string;
  trend: GaugeTrend;
  status: GaugeStatus;
  lastUpdated: string;
  thresholds?: RiverGaugeThresholds;
  trendData?: number[];
  className?: string;
}

const STATUS_CONFIG: Record<
  GaugeStatus,
  {
    label: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    dotColor: string;
    strokeColor: string;
    barGradient: string;
  }
> = {
  major_flood: {
    label: "Major Flood",
    badgeBg: "bg-rose-50",
    badgeText: "text-rose-700",
    badgeBorder: "border-rose-200/80",
    dotColor: "bg-rose-500",
    strokeColor: "#f43f5e",
    barGradient: "from-rose-400 to-rose-600",
  },
  minor_flood: {
    label: "Minor Flood",
    badgeBg: "bg-orange-50",
    badgeText: "text-orange-700",
    badgeBorder: "border-orange-200/80",
    dotColor: "bg-orange-500",
    strokeColor: "#f97316",
    barGradient: "from-amber-400 to-orange-500",
  },
  alert: {
    label: "Alert Level",
    badgeBg: "bg-amber-50",
    badgeText: "text-amber-800",
    badgeBorder: "border-amber-200/80",
    dotColor: "bg-amber-500",
    strokeColor: "#f59e0b",
    barGradient: "from-yellow-400 to-amber-500",
  },
  normal: {
    label: "Normal",
    badgeBg: "bg-emerald-50",
    badgeText: "text-emerald-700",
    badgeBorder: "border-emerald-200/80",
    dotColor: "bg-emerald-500",
    strokeColor: "#10b981",
    barGradient: "from-emerald-400 to-emerald-500",
  },
};

/**
 * Builds a smooth SVG curve path and closed area polygon for the compact sparkline.
 */
function generateSparklinePaths(points: number[], width = 280, height = 32) {
  if (points.length < 2) return { path: "", area: "", lastPoint: { x: 0, y: 0 } };

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const paddingY = 4;
  const usableHeight = height - paddingY * 2;

  const coords = points.map((val, idx) => ({
    x: (idx / (points.length - 1)) * width,
    y: height - paddingY - ((val - min) / range) * usableHeight,
  }));

  // Build smooth cubic bezier curve through points
  let d = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i === 0 ? 0 : i - 1];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2 < coords.length ? i + 2 : coords.length - 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  const last = coords[coords.length - 1];
  const area = `${d} L ${width} ${height} L 0 ${height} Z`;

  return { path: d, area, lastPoint: last };
}

export function RiverGaugeCard({
  riverName,
  gaugeName,
  currentLevel,
  unit = "m",
  trend,
  status,
  lastUpdated,
  thresholds,
  trendData,
  className = "",
}: RiverGaugeCardProps) {
  const gradientId = useId();
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.normal;

  // Default realistic 48-hour trend data if custom array not supplied
  const points =
    trendData && trendData.length > 2
      ? trendData
      : trend === "rising"
      ? [currentLevel - 1.8, currentLevel - 1.4, currentLevel - 1.1, currentLevel - 0.7, currentLevel - 0.3, currentLevel]
      : trend === "falling"
      ? [currentLevel + 1.6, currentLevel + 1.2, currentLevel + 0.9, currentLevel + 0.5, currentLevel + 0.2, currentLevel]
      : [currentLevel - 0.1, currentLevel + 0.15, currentLevel - 0.05, currentLevel + 0.1, currentLevel, currentLevel];

  const { path, area, lastPoint } = generateSparklinePaths(points, 280, 32);

  // Percentage for progress bar (capped between 6% and 100%)
  const maxThreshold = thresholds?.max || (thresholds?.major ? thresholds.major * 1.15 : 10);
  const fillPercentage = Math.min(Math.max(Math.round((currentLevel / maxThreshold) * 100), 6), 100);

  return (
    <article
      className={`group relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-100/50 bg-white p-4 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgb(0,0,0,0.07)] ${className}`}
    >
      {/* Top Header: River Name & Cute Pill Status Badge */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs">💧</span>
            <h3 className="text-base font-bold tracking-tight text-slate-800">
              {riverName}
            </h3>
          </div>
          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-gray-400">
            {gaugeName}
          </p>
        </div>

        {/* Minimalist Pill Status Badge providing the main color pop */}
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider transition-colors ${cfg.badgeBg} ${cfg.badgeText} ${cfg.badgeBorder}`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${cfg.dotColor} ${
              status === "major_flood" || status === "minor_flood" ? "animate-pulse" : ""
            }`}
          />
          {cfg.label}
        </span>
      </div>

      {/* Primary Metric & Crisp Trend Indicator */}
      <div className="mt-2.5 flex items-baseline justify-between">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums text-slate-900">
            {currentLevel.toFixed(1)}
          </span>
          <span className="text-xs font-medium text-gray-400">
            {unit}
          </span>
        </div>

        {/* Trend Indicator */}
        <div
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-tight ${
            trend === "rising"
              ? "bg-rose-50 text-rose-600"
              : trend === "falling"
              ? "bg-emerald-50 text-emerald-600"
              : "bg-slate-50 text-slate-500"
          }`}
        >
          {trend === "rising" && <span className="text-[9px]">▲</span>}
          {trend === "falling" && <span className="text-[9px]">▼</span>}
          {trend === "steady" && <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />}
          <span className="capitalize">{trend}</span>
        </div>
      </div>

      {/* Compact 48-Hour Sparkline Trend Curve (h-8) */}
      <div className="mt-2 relative w-full">
        <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-wider text-gray-400 mb-0.5">
          <span>48h Trend Curve</span>
          <span className="text-[9px] uppercase tracking-wider text-gray-400">{trend}</span>
        </div>

        <div className="h-8 w-full overflow-hidden rounded-md bg-slate-50/40 p-0.5">
          <svg
            viewBox="0 0 280 32"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={cfg.strokeColor} stopOpacity="0.18" />
                <stop offset="100%" stopColor={cfg.strokeColor} stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Gradient Area Fill */}
            <path d={area} fill={`url(#${gradientId})`} />

            {/* Sparkline Stroke */}
            <path
              d={path}
              fill="none"
              stroke={cfg.strokeColor}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Live Endpoint Pulse Dot */}
            <circle
              cx={lastPoint.x}
              cy={lastPoint.y}
              r="2.5"
              fill={cfg.strokeColor}
            />
            <circle
              cx={lastPoint.x}
              cy={lastPoint.y}
              r="5"
              fill={cfg.strokeColor}
              opacity="0.25"
              className="animate-ping"
            />
          </svg>
        </div>
      </div>

      {/* Thin & Elegant Progress Bar (h-1.5) with Thresholds */}
      <div className="mt-2">
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out ${cfg.barGradient}`}
            style={{ width: `${fillPercentage}%` }}
          />
        </div>

        {/* Threshold Markers */}
        {thresholds && (
          <div className="mt-1 flex justify-between text-[9px] font-medium uppercase tracking-wider text-gray-400 px-0.5">
            <span>Alert {thresholds.alert}{unit}</span>
            <span>Minor {thresholds.minor}{unit}</span>
            <span>Major {thresholds.major}{unit}</span>
          </div>
        )}
      </div>

      {/* Bottom Footer: Minimalist Timestamp */}
      <div className="mt-2.5 pt-2 border-t border-slate-100/60 flex items-center justify-between text-[9px] font-medium uppercase tracking-wider text-gray-400">
        <span>
          {lastUpdated.toUpperCase().startsWith("UPDATED") ? lastUpdated.toUpperCase() : `UPDATED ${lastUpdated.toUpperCase()}`}
        </span>
        <span className="lowercase">
          auto-synced
        </span>
      </div>
    </article>
  );
}

export default RiverGaugeCard;
