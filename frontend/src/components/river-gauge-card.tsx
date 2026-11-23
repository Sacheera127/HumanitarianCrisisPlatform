"use client";

import React from "react";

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
  rateOfChange?: string;
  basinRainfall?: number;
  isLiveUpdating?: boolean;
  onClick?: () => void;
}

const STATUS_CONFIG: Record<
  GaugeStatus,
  {
    label: string;
    badgeBg: string;
    badgeText: string;
    dotPulse: boolean;
    barColor: string;
    accentRing: string;
    iconBg: string;
    riskColor: string;
    riskBg: string;
    riskBorder: string;
    riskIcon: string;
  }
> = {
  major_flood: {
    label: "Major Flood",
    badgeBg: "bg-rose-600",
    badgeText: "text-white",
    dotPulse: true,
    barColor: "bg-rose-600",
    accentRing: "ring-rose-500/20",
    iconBg: "bg-rose-50 text-rose-600",
    riskColor: "text-rose-700",
    riskBg: "bg-rose-50",
    riskBorder: "border-rose-100",
    riskIcon: "🚨",
  },
  minor_flood: {
    label: "Minor Flood",
    badgeBg: "bg-blue-600",
    badgeText: "text-white",
    dotPulse: true,
    barColor: "bg-blue-600",
    accentRing: "ring-blue-600/20",
    iconBg: "bg-blue-50 text-blue-700",
    riskColor: "text-blue-800",
    riskBg: "bg-blue-50",
    riskBorder: "border-blue-100",
    riskIcon: "⚠️",
  },
  alert: {
    label: "Alert",
    badgeBg: "bg-amber-500",
    badgeText: "text-white",
    dotPulse: false,
    barColor: "bg-amber-500",
    accentRing: "ring-amber-500/15",
    iconBg: "bg-amber-50 text-amber-600",
    riskColor: "text-amber-700",
    riskBg: "bg-amber-50",
    riskBorder: "border-amber-100",
    riskIcon: "⚡",
  },
  normal: {
    label: "Normal",
    badgeBg: "bg-emerald-600",
    badgeText: "text-white",
    dotPulse: false,
    barColor: "bg-emerald-500",
    accentRing: "ring-emerald-500/15",
    iconBg: "bg-emerald-50 text-emerald-600",
    riskColor: "text-emerald-700",
    riskBg: "bg-emerald-50",
    riskBorder: "border-emerald-100",
    riskIcon: "✓",
  },
};

function getRiskText(current: number, thresholds: RiverGaugeThresholds, status: GaugeStatus, unit: string) {
  if (status === "major_flood") {
    const diff = Math.abs(current - thresholds.major).toFixed(1);
    return `+${diff}${unit} above major`;
  }
  if (status === "minor_flood") {
    const diff = Math.abs(current - thresholds.minor).toFixed(1);
    return `+${diff}${unit} above minor`;
  }
  if (status === "alert") {
    const diff = Math.abs(current - thresholds.alert).toFixed(1);
    return `+${diff}${unit} in alert zone`;
  }
  const diff = Math.max(thresholds.alert - current, 0).toFixed(1);
  return `${diff}${unit} below alert`;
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
  className = "",
  rateOfChange,
  basinRainfall,
  isLiveUpdating,
  onClick,
}: RiverGaugeCardProps) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.normal;
  const maxThreshold = thresholds?.max || (thresholds?.major ? thresholds.major * 1.15 : 10);
  const fillPct = Math.min(Math.max((currentLevel / maxThreshold) * 100, 4), 100);
  const riskText = thresholds ? getRiskText(currentLevel, thresholds, status, unit) : null;

  return (
    <article
      onClick={onClick}
      className={`group relative overflow-hidden rounded-[20px] border border-slate-200/80 bg-white ring-1 ${
        cfg.accentRing
      } p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-12px_rgba(0,0,0,0.08)] ${
        onClick ? "cursor-pointer" : ""
      } ${className}`}
    >
      {/* ── Live telemetry pulse glow strip ── */}
      {isLiveUpdating && (
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500 to-transparent animate-pulse" />
      )}

      {/* ── Row 1: River identity & status badge ── */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-lg shadow-xs ring-1 ring-slate-900/[0.04] ${cfg.iconBg}`}>
            💧
          </span>
          <div className="min-w-0">
            <h3 className="text-[15px] font-extrabold tracking-tight text-slate-900 truncate leading-tight">
              {riverName}
            </h3>
            <p className="text-[11px] font-semibold text-slate-400 truncate">
              {gaugeName}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest shadow-sm ${cfg.badgeBg} ${cfg.badgeText}`}
        >
          {cfg.dotPulse ? (
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
            </span>
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
          )}
          {cfg.label}
        </span>
      </div>

      {/* ── Row 2: Big number + trend + risk chip ── */}
      <div className="mt-4 flex items-end justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-1">
            <span className={`text-[42px] leading-none font-black tracking-tighter text-slate-900 tabular-nums transition-colors duration-300 ${
              isLiveUpdating ? (trend === "rising" ? "text-rose-600" : trend === "falling" ? "text-emerald-600" : "text-blue-600") : ""
            }`}>
              {currentLevel.toFixed(1)}
            </span>
            <span className="text-base font-bold text-slate-300 -translate-y-0.5">
              {unit}
            </span>
          </div>

          {/* Catchment Basin Rainfall Indicator */}
          {basinRainfall != null && basinRainfall > 0 && (
            <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-slate-500">
              <span className="text-blue-500">🌧️</span>
              <span>Catchment: <strong>{basinRainfall.toFixed(1)} mm</strong></span>
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5 pb-1">
          {/* Trend pill */}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11px] font-bold leading-none ${
              trend === "rising"
                ? "bg-rose-50 text-rose-600"
                : trend === "falling"
                ? "bg-emerald-50 text-emerald-600"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            {trend === "rising" && <span className="text-[10px] animate-bounce">▲</span>}
            {trend === "falling" && <span className="text-[10px]">▼</span>}
            {trend === "steady" && <span className="text-[10px]">●</span>}
            <span className="capitalize">{trend}</span>
            {rateOfChange && (
              <span className="text-[10px] font-mono opacity-80 border-l border-current/20 pl-1 ml-0.5">
                {rateOfChange}
              </span>
            )}
          </span>

          {/* Risk delta chip */}
          {riskText && (
            <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-[2px] text-[10px] font-bold leading-tight ${cfg.riskBg} ${cfg.riskBorder} ${cfg.riskColor}`}>
              <span className="text-[9px]">{cfg.riskIcon}</span>
              {riskText}
            </span>
          )}
        </div>
      </div>

      {/* ── Row 3: Segmented gauge meter ── */}
      {thresholds && (
        <div className="mt-4">
          <div className="relative">
            {/* Multi-zone track */}
            <div className="flex h-2 w-full gap-[2px] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-l-full transition-all duration-500 ${
                  status === "normal" ? "bg-emerald-500" : "bg-emerald-200"
                }`}
                style={{ width: `${(thresholds.alert / maxThreshold) * 100}%` }}
              />
              <div
                className={`h-full transition-all duration-500 ${
                  status === "alert" ? "bg-amber-500" : status === "minor_flood" || status === "major_flood" ? "bg-amber-300" : "bg-amber-200"
                }`}
                style={{ width: `${((thresholds.minor - thresholds.alert) / maxThreshold) * 100}%` }}
              />
              <div
                className={`h-full transition-all duration-500 ${
                  status === "minor_flood" ? "bg-blue-600" : status === "major_flood" ? "bg-blue-400" : "bg-blue-200"
                }`}
                style={{ width: `${((thresholds.major - thresholds.minor) / maxThreshold) * 100}%` }}
              />
              <div
                className={`h-full rounded-r-full transition-all duration-500 ${
                  status === "major_flood" ? "bg-rose-600 animate-pulse" : "bg-rose-200"
                }`}
                style={{ width: `${((maxThreshold - thresholds.major) / maxThreshold) * 100}%` }}
              />
            </div>

            {/* Level pin */}
            <div
              className="absolute -top-[3px] transition-all duration-700 ease-out -translate-x-1/2 pointer-events-none"
              style={{ left: `${Math.min(Math.max(fillPct, 3), 97)}%` }}
            >
              <div className={`h-[14px] w-[6px] rounded-full border-[1.5px] border-white shadow-md ${cfg.barColor}`} />
            </div>
          </div>

          {/* Threshold labels */}
          <div className="mt-1.5 flex justify-between text-[10px] font-semibold text-slate-400">
            <span>{thresholds.alert}{unit}</span>
            <span>{thresholds.minor}{unit}</span>
            <span>{thresholds.major}{unit}</span>
          </div>
        </div>
      )}

      {/* ── Row 4: Footer ── */}
      <div className="mt-3.5 flex items-center justify-between text-[10px] font-semibold text-slate-400">
        <span className="uppercase tracking-wider">
          {lastUpdated.toUpperCase().startsWith("UPDATED") ? lastUpdated : `Updated ${lastUpdated}`}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-bold text-emerald-600 uppercase">live</span>
        </span>
      </div>
    </article>
  );
}

export default RiverGaugeCard;
