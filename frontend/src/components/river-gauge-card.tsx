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
    cardBorder: string;
    cardShadow: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    dotColor: string;
    strokeColor: string;
    fillColorStart: string;
    fillColorEnd: string;
    barGradient: string;
    accentColor: string;
  }
> = {
  major_flood: {
    label: "Major Flood",
    cardBorder: "border-rose-100 hover:border-rose-200/90",
    cardShadow: "shadow-[0_10px_30px_-12px_rgba(244,63,94,0.12)] hover:shadow-[0_16px_36px_-12px_rgba(244,63,94,0.2)]",
    badgeBg: "bg-rose-50/90",
    badgeText: "text-rose-700",
    badgeBorder: "border-rose-200/70",
    dotColor: "bg-rose-500",
    strokeColor: "#f43f5e",
    fillColorStart: "rgba(244, 63, 94, 0.22)",
    fillColorEnd: "rgba(244, 63, 94, 0.0)",
    barGradient: "from-rose-400 to-rose-600",
    accentColor: "text-rose-600",
  },
  minor_flood: {
    label: "Minor Flood",
    cardBorder: "border-orange-100 hover:border-orange-200/90",
    cardShadow: "shadow-[0_10px_30px_-12px_rgba(249,115,22,0.12)] hover:shadow-[0_16px_36px_-12px_rgba(249,115,22,0.2)]",
    badgeBg: "bg-orange-50/90",
    badgeText: "text-orange-700",
    badgeBorder: "border-orange-200/70",
    dotColor: "bg-orange-500",
    strokeColor: "#f97316",
    fillColorStart: "rgba(249, 115, 22, 0.22)",
    fillColorEnd: "rgba(249, 115, 22, 0.0)",
    barGradient: "from-amber-400 to-orange-500",
    accentColor: "text-orange-600",
  },
  alert: {
    label: "Alert Level",
    cardBorder: "border-amber-100 hover:border-amber-200/90",
    cardShadow: "shadow-[0_10px_30px_-12px_rgba(245,158,11,0.12)] hover:shadow-[0_16px_36px_-12px_rgba(245,158,11,0.2)]",
    badgeBg: "bg-amber-50/90",
    badgeText: "text-amber-800",
    badgeBorder: "border-amber-200/70",
    dotColor: "bg-amber-500",
    strokeColor: "#f59e0b",
    fillColorStart: "rgba(245, 158, 11, 0.22)",
    fillColorEnd: "rgba(245, 158, 11, 0.0)",
    barGradient: "from-yellow-400 to-amber-500",
    accentColor: "text-amber-600",
  },
  normal: {
    label: "Normal",
    cardBorder: "border-emerald-100 hover:border-emerald-200/90",
    cardShadow: "shadow-[0_10px_30px_-12px_rgba(16,185,129,0.1)] hover:shadow-[0_16px_36px_-12px_rgba(16,185,129,0.18)]",
    badgeBg: "bg-emerald-50/90",
    badgeText: "text-emerald-700",
    badgeBorder: "border-emerald-200/70",
    dotColor: "bg-emerald-500",
    strokeColor: "#10b981",
    fillColorStart: "rgba(16, 185, 129, 0.22)",
    fillColorEnd: "rgba(16, 185, 129, 0.0)",
    barGradient: "from-emerald-400 to-emerald-500",
    accentColor: "text-emerald-600",
  },
};

/**
 * Builds a smooth SVG curve path and closed area polygon for the 48-hour sparkline.
 */
function generateSparklinePaths(points: number[], width = 280, height = 44) {
  if (points.length < 2) return { path: "", area: "", lastPoint: { x: 0, y: 0 } };

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const paddingY = 6;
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

  const { path, area, lastPoint } = generateSparklinePaths(points, 280, 44);

  // Percentage for progress bar (capped between 5% and 100%)
  const maxThreshold = thresholds?.max || (thresholds?.major ? thresholds.major * 1.15 : 10);
  const fillPercentage = Math.min(Math.max(Math.round((currentLevel / maxThreshold) * 100), 6), 100);

  return (
    <article
      className={`group relative overflow-hidden rounded-3xl border bg-white/95 p-5 sm:p-6 backdrop-blur-xs transition-all duration-300 hover:-translate-y-0.5 ${cfg.cardBorder} ${cfg.cardShadow} ${className}`}
    >
      {/* Top Header: River Name & Cute Pill Status Badge */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-sm">💧</span>
            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-slate-800">
              {riverName}
            </h3>
          </div>
          <p className="mt-0.5 text-xs font-medium text-slate-400">
            {gaugeName}
          </p>
        </div>

        {/* Minimalist Pill Status Badge */}
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-xs transition-colors ${cfg.badgeBg} ${cfg.badgeText} ${cfg.badgeBorder}`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${cfg.dotColor} ${
              status === "major_flood" || status === "minor_flood" ? "animate-pulse" : ""
            }`}
          />
          {cfg.label}
        </span>
      </div>

      {/* Primary Metric & Real-time Trend Indicator */}
      <div className="mt-4 flex items-baseline justify-between">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums text-slate-900">
            {currentLevel.toFixed(1)}
          </span>
          <span className="text-sm font-semibold text-slate-400">
            {unit}
          </span>
        </div>

        {/* Trend Indicator with Direction Arrow */}
        <div
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold transition-all ${
            trend === "rising"
              ? "bg-rose-50/80 text-rose-600"
              : trend === "falling"
              ? "bg-emerald-50/80 text-emerald-600"
              : "bg-slate-50/80 text-slate-600"
          }`}
        >
          {trend === "rising" && <span>▲</span>}
          {trend === "falling" && <span>▼</span>}
          {trend === "steady" && <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />}
          <span className="capitalize">{trend}</span>
        </div>
      </div>

      {/* 48-Hour Subtle Sparkline Trend Curve */}
      <div className="mt-3 relative w-full">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
          <span>48h Trend Curve</span>
          <span className="opacity-75">{trend}</span>
        </div>

        <div className="h-11 w-full overflow-hidden rounded-xl bg-slate-50/60 p-1">
          <svg
            viewBox="0 0 280 44"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={cfg.strokeColor} stopOpacity="0.25" />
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
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Live Endpoint Pulse Dot */}
            <circle
              cx={lastPoint.x}
              cy={lastPoint.y}
              r="3.5"
              fill={cfg.strokeColor}
              className="drop-shadow-xs"
            />
            <circle
              cx={lastPoint.x}
              cy={lastPoint.y}
              r="6.5"
              fill={cfg.strokeColor}
              opacity="0.3"
              className="animate-ping"
            />
          </svg>
        </div>
      </div>

      {/* Progress Bar with Water Level Gauge */}
      <div className="mt-3.5">
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out ${cfg.barGradient}`}
            style={{ width: `${fillPercentage}%` }}
          />
        </div>

        {/* Threshold Markers */}
        {thresholds && (
          <div className="mt-1.5 flex justify-between text-[10px] font-semibold text-slate-400 px-0.5">
            <span>Alert {thresholds.alert}{unit}</span>
            <span>Minor {thresholds.minor}{unit}</span>
            <span>Major {thresholds.major}{unit}</span>
          </div>
        )}
      </div>

      {/* Bottom Footer: Last Updated Text */}
      <div className="mt-4 pt-3 border-t border-slate-100/90 flex items-center justify-between text-[10px] font-bold tracking-wider">
        <span className="text-slate-400 uppercase">
          {lastUpdated.toUpperCase().startsWith("UPDATED") ? lastUpdated.toUpperCase() : `UPDATED ${lastUpdated.toUpperCase()}`}
        </span>
        <span className="text-slate-400 font-medium lowercase">
          auto-synced
        </span>
      </div>
    </article>
  );
}

export default RiverGaugeCard;
