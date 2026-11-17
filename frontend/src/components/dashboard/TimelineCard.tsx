"use client";

import { useState } from "react";

export interface TimelineStep {
  id: string;
  title: string;
  status: 'completed' | 'active' | 'pending' | 'failed';
  timestamp?: string;
  description?: string;
  metadata?: Record<string, string>;
}

interface TimelineCardProps {
  steps: TimelineStep[];
  onStepClick?: (step: TimelineStep) => void;
}

const STATUS_STYLES = {
  completed: {
    dot: 'bg-emerald-500 ring-emerald-100',
    line: 'bg-emerald-200',
    text: 'text-emerald-700',
    icon: '✓',
  },
  active: {
    dot: 'bg-[#F97316] ring-orange-100 animate-pulse',
    line: 'bg-slate-200',
    text: 'text-[#F97316]',
    icon: '●',
  },
  pending: {
    dot: 'bg-slate-300 ring-slate-100',
    line: 'bg-slate-200',
    text: 'text-slate-500',
    icon: '○',
  },
  failed: {
    dot: 'bg-rose-500 ring-rose-100',
    line: 'bg-rose-200',
    text: 'text-rose-700',
    icon: '✕',
  },
};

function formatTimestamp(timestamp?: string): string {
  if (!timestamp) return '';
  
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function TimelineCard({ steps, onStepClick }: TimelineCardProps) {
  const [expandedSteps, setExpandedSteps] = useState<Set<string>>(new Set());

  const toggleExpand = (stepId: string) => {
    const newExpanded = new Set(expandedSteps);
    if (newExpanded.has(stepId)) {
      newExpanded.delete(stepId);
    } else {
      newExpanded.add(stepId);
    }
    setExpandedSteps(newExpanded);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="relative">
        {steps.map((step, idx) => {
          const style = STATUS_STYLES[step.status];
          const isLast = idx === steps.length - 1;
          const isExpanded = expandedSteps.has(step.id);
          const hasMetadata = step.metadata && Object.keys(step.metadata).length > 0;
          const isClickable = onStepClick || step.description || hasMetadata;

          return (
            <div key={step.id} className="relative">
              {/* Connecting Line */}
              {!isLast && (
                <div
                  className={`absolute left-3 top-8 w-0.5 h-full ${style.line}`}
                  style={{ height: 'calc(100% + 0.5rem)' }}
                />
              )}

              {/* Timeline Item */}
              <div
                className={`relative flex gap-4 pb-6 ${
                  isClickable ? 'cursor-pointer group' : ''
                }`}
                onClick={() => {
                  if (step.description || hasMetadata) toggleExpand(step.id);
                  if (onStepClick) onStepClick(step);
                }}
              >
                {/* Status Dot */}
                <div className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${style.dot} ring-4 ${style.dot.split(' ')[1]}`}>
                  <span className="text-xs font-bold text-white">{style.icon}</span>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h4 className={`text-sm font-bold ${style.text} ${isClickable ? 'group-hover:underline' : ''}`}>
                        {step.title}
                      </h4>
                      {step.timestamp && (
                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          {formatTimestamp(step.timestamp)}
                        </p>
                      )}
                    </div>

                    {/* Expand indicator */}
                    {(step.description || hasMetadata) && (
                      <button
                        type="button"
                        className="text-slate-400 hover:text-slate-600 transition-transform"
                        style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    )}
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="mt-3 space-y-2 animate-fade-up">
                      {step.description && (
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {step.description}
                        </p>
                      )}
                      {hasMetadata && (
                        <div className="rounded-lg bg-slate-50 border border-slate-100 p-3 space-y-1">
                          {Object.entries(step.metadata!).map(([key, value]) => (
                            <div key={key} className="flex justify-between text-xs">
                              <span className="font-semibold text-slate-600">{key}:</span>
                              <span className="text-slate-900">{value}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
